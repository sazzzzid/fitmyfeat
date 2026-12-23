import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CommunicationGate } from "@/features/communications/components/owner/communication-gate";
import { PERMISSIONS, type GymStatus, type Permission } from "@/constants/permissions";
import type { CurrentUser, StaffSession } from "@/lib/session/types";

const { getMyGym, getCurrentUser } = vi.hoisted(() => ({ getMyGym: vi.fn(), getCurrentUser: vi.fn() }));

vi.mock("@/features/gym-setup/api/gyms.fetchers", () => ({ getMyGym: () => getMyGym() }));
vi.mock("@/features/auth/api/auth.fetchers", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/session/session.fetchers", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

const OWNER: Permission[] = [
  PERMISSIONS.MANAGE_GYM_SETUP,
  PERMISSIONS.MANAGE_GYM_FINANCE,
  PERMISSIONS.MANAGE_COMMUNICATIONS,
  PERMISSIONS.GYM_WEBSITE,
];

const STAFF: StaffSession = {
  gymId: "gym-1",
  title: "accountant",
  template: "Manager",
  view: true,
  create: true,
  manage: true,
  disabled: false,
};

function account(permissions: Permission[], staff?: StaffSession): CurrentUser {
  return { id: "u1", email: "u@gym.test", role: staff ? "Gym_Staff" : "Gym_Owner", permissions, ...(staff ? { staff } : {}) };
}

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

describe("CommunicationGate", () => {
  it("shows the page to an owner of an active gym", async () => {
    getCurrentUser.mockResolvedValue(account(OWNER));
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<CommunicationGate>{CONTENT}</CommunicationGate>);
    expect(await screen.findByText("Feature content")).toBeTruthy();
  });

  it("blocks a gym that is not active", async () => {
    getCurrentUser.mockResolvedValue(account(OWNER));
    getMyGym.mockResolvedValue(gym("pending"));
    renderGate(<CommunicationGate>{CONTENT}</CommunicationGate>);
    expect(await screen.findByText("Communication is available once your gym is active.")).toBeTruthy();
  });

  it("never lets staff in, whatever their permissions", async () => {
    getCurrentUser.mockResolvedValue(account(OWNER, STAFF));
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<CommunicationGate>{CONTENT}</CommunicationGate>);
    expect(await screen.findByText("You do not have access.")).toBeTruthy();
    expect(screen.queryByText("Feature content")).toBeNull();
  });

  it("refuses an account without the permission", async () => {
    getCurrentUser.mockResolvedValue(account([PERMISSIONS.MANAGE_GYM_SETUP]));
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<CommunicationGate>{CONTENT}</CommunicationGate>);
    expect(await screen.findByText("You do not have access.")).toBeTruthy();
  });
});
