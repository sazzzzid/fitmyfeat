import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StaffGate } from "@/features/staff/components/owner/staff-gate";
import type { GymStatus } from "@/constants/permissions";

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

describe("StaffGate", () => {
  it.each<[GymStatus, boolean]>([
    ["active", true],
    ["pending", false],
    ["setup_in_progress", false],
  ])("for a %s gym shows the page: %s", async (status, shown) => {
    getMyGym.mockResolvedValue(gym(status));
    renderGate(<StaffGate canReadGym>{CONTENT}</StaffGate>);
    if (shown) {
      expect(await screen.findByText("Feature content")).toBeTruthy();
    } else {
      expect(await screen.findByText("Staff management is available after your gym is approved.")).toBeTruthy();
    }
  });
});
