import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MembersGate } from "@/features/members/components/members/members-gate";
import type { GymStatus } from "@/constants/permissions";
import { ApiError } from "@/lib/api/client";

const { getMyGym, getCurrentUser } = vi.hoisted(() => ({ getMyGym: vi.fn(), getCurrentUser: vi.fn() }));

vi.mock("@/features/gym-setup/api/gyms.fetchers", () => ({ getMyGym: () => getMyGym() }));
vi.mock("@/features/auth/api/auth.fetchers", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/session/session.fetchers", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

function gym(status: GymStatus) {
  return { id: "gym-1", status, gymCode: "0001", gymName: "Iron", address: null, contact: null, timing: null, logoValue: null, contactEmail: null, description: null, mapsUrl: null };
}

function renderGate(gate: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{gate}</QueryClientProvider>);
}

const CONTENT = <p>Feature content</p>;

beforeEach(() => {
  getMyGym.mockReset();
  getCurrentUser.mockReset();
});

describe("MembersGate", () => {
  it("shows the page for an active gym", async () => {
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<MembersGate canReadGym>{CONTENT}</MembersGate>);
    expect(await screen.findByText("Feature content")).toBeTruthy();
  });

  it("blocks a gym that is still pending", async () => {
    getMyGym.mockResolvedValue(gym("pending"));
    renderGate(<MembersGate canReadGym>{CONTENT}</MembersGate>);
    expect(await screen.findByText("Member management is available after your gym is approved.")).toBeTruthy();
    expect(screen.queryByText("Feature content")).toBeNull();
  });

  it("leaves the decision to the API when the gym cannot be read (staff)", () => {
    renderGate(<MembersGate canReadGym={false}>{CONTENT}</MembersGate>);
    expect(screen.getByText("Feature content")).toBeTruthy();
    expect(getMyGym).not.toHaveBeenCalled();
  });

  it("shows the forbidden state on a 403", async () => {
    getMyGym.mockRejectedValue(new ApiError(403, "Permission is disabled"));
    renderGate(<MembersGate canReadGym>{CONTENT}</MembersGate>);
    expect(await screen.findByText("You do not have access.")).toBeTruthy();
  });
});
