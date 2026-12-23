import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiClient, CSRF_HEADER, CSRF_HEADER_VALUE, publicApiClient } from "@/lib/api/client";
import { isSessionDialogOpen, sessionAbandoned, sessionRestored } from "@/lib/session/session-expiry";

type Sent = InternalAxiosRequestConfig;

/** An adapter that answers each call with the next status and records what was sent. */
function server(statuses: number[], headers: Record<string, string> = {}) {
  const sent: Sent[] = [];
  const adapter = vi.fn(async (config: Sent) => {
    sent.push(config);
    const status = statuses[Math.min(sent.length - 1, statuses.length - 1)] ?? 200;
    const response = {
      data: status >= 400 ? { statusCode: status, message: `status ${status}` } : { ok: true },
      status,
      statusText: "",
      headers,
      config,
    } as AxiosResponse;
    if (status >= 400) {
      throw new AxiosError(`status ${status}`, "ERR_BAD_RESPONSE", config, {}, response);
    }
    return response;
  });
  return { adapter, sent };
}

beforeEach(() => {
  vi.stubGlobal("window", {
    location: { pathname: "/owner/members", search: "", hash: "", protocol: "https:", assign: vi.fn() },
  });
});

afterEach(() => {
  sessionAbandoned(new Error("test cleanup"));
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("apiClient requests", () => {
  it("never sends an Authorization header and always sends the session cookie", async () => {
    const { adapter, sent } = server([200]);
    await apiClient.get("/auth/me", { adapter });
    await apiClient.post("/members", { fullName: "Asha" }, { adapter });
    for (const config of sent) {
      expect(config.headers.has("Authorization")).toBe(false);
      expect(config.withCredentials).toBe(true);
    }
  });

  it("sends the CSRF header on every change once it is turned on", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEND_CSRF_HEADER", "true");
    const { adapter, sent } = server([200]);
    await apiClient.post("/a", {}, { adapter });
    await apiClient.put("/a", {}, { adapter });
    await apiClient.patch("/a", {}, { adapter });
    await apiClient.delete("/a", { adapter });
    await apiClient.get("/a", { adapter });
    expect(sent.map((config) => config.headers.get(CSRF_HEADER))).toEqual([
      CSRF_HEADER_VALUE,
      CSRF_HEADER_VALUE,
      CSRF_HEADER_VALUE,
      CSRF_HEADER_VALUE,
      undefined,
    ]);
  });

  it("does not send the CSRF header while it is off", async () => {
    const { adapter, sent } = server([200]);
    await apiClient.post("/a", {}, { adapter });
    expect(sent[0]?.headers.has(CSRF_HEADER)).toBe(false);
  });
});

describe("publicApiClient", () => {
  it("sends no cookie and no session headers", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEND_CSRF_HEADER", "true");
    const { adapter, sent } = server([200]);
    await publicApiClient.post("/website-enquiries", { subdomain: "gym" }, { adapter });
    expect(sent[0]?.withCredentials).toBe(false);
    expect(sent[0]?.headers.has("Authorization")).toBe(false);
    expect(sent[0]?.headers.has(CSRF_HEADER)).toBe(false);
  });

  it("does not open the session dialog on a 401", async () => {
    const { adapter } = server([401]);
    await expect(publicApiClient.post("/website-trials", {}, { adapter })).rejects.toBeInstanceOf(ApiError);
    expect(isSessionDialogOpen()).toBe(false);
  });
});

describe("ApiError details", () => {
  it("keeps the request id and the Retry-After seconds", async () => {
    const { adapter } = server([429], { "x-request-id": "req-123", "retry-after": "30" });
    const error: unknown = await apiClient.post("/auth/sign-in", {}, { adapter }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ statusCode: 429, requestId: "req-123", retryAfterSeconds: 30 });
  });

  it("leaves both empty when the headers are missing", async () => {
    const { adapter } = server([500]);
    const error: unknown = await apiClient.get("/x", { adapter }).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ statusCode: 500, requestId: null, retryAfterSeconds: null });
  });
});

describe("a 401 while a page is open", () => {
  it("holds a change, opens one dialog, and resends each change once after sign-in", async () => {
    const { adapter, sent } = server([401, 401, 401, 401, 401, 200]);
    const saves = Array.from({ length: 5 }, (_, index) => apiClient.post(`/members/${index}`, {}, { adapter }));
    await vi.waitFor(() => expect(sent).toHaveLength(5));
    expect(isSessionDialogOpen()).toBe(true);

    sessionRestored();

    const results = await Promise.all(saves);
    expect(results.every((result) => result.status === 200)).toBe(true);
    expect(sent).toHaveLength(10);
    expect(sent.slice(5).every((config) => config.sessionRetry === true)).toBe(true);
  });

  it("fails the change with the 401 when the user gives up", async () => {
    const { adapter, sent } = server([401]);
    const save = apiClient.patch("/members/1", {}, { adapter });
    await vi.waitFor(() => expect(isSessionDialogOpen()).toBe(true));
    sessionAbandoned(new Error("signed out"));
    await expect(save).rejects.toMatchObject({ statusCode: 401 });
    expect(sent).toHaveLength(1);
  });

  it("does not resend a change twice", async () => {
    const { adapter, sent } = server([401]);
    const save = apiClient.post("/members", {}, { adapter });
    await vi.waitFor(() => expect(isSessionDialogOpen()).toBe(true));
    sessionRestored();
    await expect(save).rejects.toMatchObject({ statusCode: 401 });
    expect(sent).toHaveLength(2);
  });

  it("rejects a read at once and leaves it to the query cache", async () => {
    const { adapter } = server([401]);
    await expect(apiClient.get("/members", { adapter })).rejects.toMatchObject({ statusCode: 401 });
    expect(isSessionDialogOpen()).toBe(false);
  });

  it("does not hold a failed sign-in", async () => {
    const { adapter } = server([401]);
    await expect(apiClient.post("/auth/sign-in", {}, { adapter })).rejects.toMatchObject({ statusCode: 401 });
    expect(isSessionDialogOpen()).toBe(false);
  });
});
