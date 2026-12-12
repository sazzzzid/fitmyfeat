import { afterEach, describe, expect, it, vi } from "vitest";
import { healthReport, probeApi, shortVersion } from "@/lib/health";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("probeApi", () => {
  it("counts any HTTP answer, including 401, as reachable", async () => {
    const load = vi.fn(async () => new Response(null, { status: 401 }));
    await expect(probeApi("https://api.test/", load)).resolves.toBe(true);
    expect(load).toHaveBeenCalledWith("https://api.test/auth/me", expect.objectContaining({ cache: "no-store" }));
  });

  it("reports a network failure and a missing URL as unreachable", async () => {
    const load = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(probeApi("https://api.test", load)).resolves.toBe(false);
    await expect(probeApi(undefined, load)).resolves.toBe(false);
  });
});

describe("healthReport", () => {
  it("returns the deployed commit", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "4e574ae0123456789abcdef0123456789abcdef0");
    const report = await healthReport("https://api.test", vi.fn(async () => new Response("ok")));
    expect(report).toEqual({ version: "4e574ae0123456789abcdef0123456789abcdef0", apiReachable: true });
  });
});

describe("shortVersion", () => {
  it("shortens a commit hash and keeps other text", () => {
    expect(shortVersion("4e574ae0123456789abcdef")).toBe("4e574ae");
    expect(shortVersion("unknown")).toBe("unknown");
  });
});
