import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionExpiredDialog } from "@/components/auth/session-expired-dialog";
import { MemberDialog } from "@/components/owner/member-dialog";
import { apiClient } from "@/lib/api/client";
import { sessionAbandoned } from "@/lib/session/session-expiry";
import type { CurrentUser } from "@/lib/session/types";
import type { Member } from "@/types/member";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

const owner: CurrentUser = { id: "owner-1", email: "owner@gym.test", role: "Gym_Owner", permissions: ["manage_members"] };

const member: Member = {
  id: "member-1",
  memberCode: "0001",
  fullName: "Asha Rao",
  contact: "9000000000",
  gender: null,
  notes: null,
  leftAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  accountStatus: "active",
  tags: [],
  branchId: null,
  imageValue: null,
  membership: null,
};

interface Call {
  method: string;
  url: string;
  retried: boolean;
}

/** The session has ended: the first member save gets a 401, everything after that succeeds. */
function expiredSessionServer(signedInAs: CurrentUser) {
  const calls: Call[] = [];
  let patches = 0;
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const method = (config.method ?? "get").toLowerCase();
    const url = config.url ?? "";
    calls.push({ method, url, retried: config.sessionRetry === true });
    const reply = (status: number, data: unknown): AxiosResponse => ({ data, status, statusText: "", headers: {}, config });
    if (method === "patch" && url.startsWith("/members/")) {
      patches += 1;
      if (patches === 1) {
        const response = reply(401, { statusCode: 401, message: "Authenticated_Session is required" });
        throw new AxiosError("401", "ERR_BAD_REQUEST", config, {}, response);
      }
      return reply(200, { ...member, fullName: "Asha R. Rao" });
    }
    if (url === "/auth/sign-in") {
      return reply(200, {});
    }
    if (url === "/auth/me") {
      return reply(200, signedInAs);
    }
    return reply(200, {});
  };
  return { adapter, calls };
}

const defaultAdapter = apiClient.defaults.adapter;

function renderPage(onOpenChange: (open: boolean) => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return render(
    <>
      <MemberDialog open member={member} onOpenChange={onOpenChange} />
      <SessionExpiredDialog user={owner} />
    </>,
    { wrapper: Wrapper },
  );
}

beforeEach(() => {
  window.history.replaceState(null, "", "/owner/members");
});

afterEach(() => {
  apiClient.defaults.adapter = defaultAdapter;
  sessionAbandoned(new Error("cleanup"));
});

describe("session expiry during a save", () => {
  it("keeps the unsaved member form, signs in inside the dialog, and saves once more", async () => {
    const server = expiredSessionServer(owner);
    apiClient.defaults.adapter = server.adapter;
    const onOpenChange = vi.fn();
    renderPage(onOpenChange);

    const name = screen.getByLabelText("Full name") as HTMLInputElement;
    fireEvent.input(name, { target: { value: "Asha R. Rao" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Your session ended.")).toBeTruthy();
    expect((screen.getByLabelText("Full name") as HTMLInputElement).value).toBe("Asha R. Rao");

    fireEvent.input(screen.getByLabelText("Password"), { target: { value: "owner-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    const patches = server.calls.filter((call) => call.method === "patch");
    expect(patches).toEqual([
      { method: "patch", url: "/members/member-1", retried: false },
      { method: "patch", url: "/members/member-1", retried: true },
    ]);
    expect(screen.queryByText("Your session ended.")).toBeNull();
  });

  it("does not resend the change when another account signs in", async () => {
    const server = expiredSessionServer({ ...owner, id: "someone-else" });
    apiClient.defaults.adapter = server.adapter;
    const assign = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, assign, pathname: "/owner/members" });
    renderPage(vi.fn());

    fireEvent.input(screen.getByLabelText("Full name"), { target: { value: "Changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Your session ended.");
    fireEvent.input(screen.getByLabelText("Password"), { target: { value: "other-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(assign).toHaveBeenCalled());
    expect(server.calls.filter((call) => call.method === "patch")).toHaveLength(1);
    vi.restoreAllMocks();
  });
});
