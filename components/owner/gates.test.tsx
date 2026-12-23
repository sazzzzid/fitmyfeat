import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActiveGymSetupGate } from "@/components/owner/active-gym-setup-gate";
import { CommunicationGate } from "@/components/owner/communication-gate";
import { GymFinanceGate } from "@/components/owner/gym-finance-gate";
import { MembersGate } from "@/components/owner/members-gate";
import { StaffGate } from "@/components/owner/staff-gate";
import { PERMISSIONS, type GymStatus, type Permission } from "@/constants/permissions";
import { ApiError } from "@/lib/api/client";
import type { CurrentUser, StaffSession } from "@/lib/session/types";

const { getMyGym, getCurrentUser } = vi.hoisted(() => ({ getMyGym: vi.fn(), getCurrentUser: vi.fn() }));

vi.mock("@/lib/api/gyms", () => ({ getMyGym: () => getMyGym() }));
vi.mock("@/lib/api/auth", () => ({ signOut: vi.fn() }));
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

describe.each([
  ["GymFinanceGate", GymFinanceGate, "Gym finance is available once your gym is active."],
  ["CommunicationGate", CommunicationGate, "Communication is available once your gym is active."],
  ["ActiveGymSetupGate", ActiveGymSetupGate, "This is available once your gym is active."],
] as const)("%s", (_name, Gate, blocked) => {
  it("shows the page to an owner of an active gym", async () => {
    getCurrentUser.mockResolvedValue(account(OWNER));
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<Gate>{CONTENT}</Gate>);
    expect(await screen.findByText("Feature content")).toBeTruthy();
  });

  it("blocks a gym that is not active", async () => {
    getCurrentUser.mockResolvedValue(account(OWNER));
    getMyGym.mockResolvedValue(gym("pending"));
    renderGate(<Gate>{CONTENT}</Gate>);
    expect(await screen.findByText(blocked)).toBeTruthy();
  });

  it("never lets staff in, whatever their permissions", async () => {
    getCurrentUser.mockResolvedValue(account(OWNER, STAFF));
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<Gate>{CONTENT}</Gate>);
    expect(await screen.findByText("You do not have access.")).toBeTruthy();
    expect(screen.queryByText("Feature content")).toBeNull();
  });

  it("refuses an account without the permission", async () => {
    getCurrentUser.mockResolvedValue(account([PERMISSIONS.MANAGE_GYM_SETUP]));
    getMyGym.mockResolvedValue(gym("active"));
    renderGate(<Gate>{CONTENT}</Gate>);
    expect(await screen.findByText("You do not have access.")).toBeTruthy();
  });
});
