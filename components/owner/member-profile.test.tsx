import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemberProfileScreen } from "@/components/owner/member-profile";
import { PERMISSIONS } from "@/constants/permissions";
import type { MemberProfile } from "@/types/member";

const { getCurrentUser, getMemberProfile, restoreMember } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getMemberProfile: vi.fn(),
  restoreMember: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api/auth", () => ({ getCurrentUser: () => getCurrentUser(), signOut: vi.fn() }));
vi.mock("@/lib/api/members", async (importOriginal: () => Promise<typeof import("@/lib/api/members")>) => ({
  ...(await importOriginal()),
  getMemberProfile: (...args: unknown[]) => getMemberProfile(...args),
  getMemberHistory: () => Promise.resolve({ events: [] }),
  restoreMember: (...args: unknown[]) => restoreMember(...args),
}));

const LEFT: MemberProfile = {
  id: "m-left",
  memberCode: "0007",
  fullName: "Ravi Kumar",
  contact: "9000000001",
  gender: "male",
  notes: null,
  leftAt: "2026-11-30T10:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  accountStatus: "active",
  tags: [],
  branchId: null,
  imageValue: null,
  membership: null,
  branch: null,
  documents: [],
  entries: [],
};

function renderProfile() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemberProfileScreen id="m-left" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  // No gym setup permission, so the profile does not load the branch list.
  getCurrentUser.mockResolvedValue({ id: "u1", email: "o@gym.test", role: "Gym_Owner", permissions: [PERMISSIONS.MANAGE_MEMBERS] });
  getMemberProfile.mockReset();
  restoreMember.mockReset();
});

describe("profile of a member who has left", () => {
  it("shows the Left status and restores the member", async () => {
    getMemberProfile.mockResolvedValueOnce(LEFT).mockResolvedValue({ ...LEFT, leftAt: null });
    restoreMember.mockResolvedValue({ ...LEFT, leftAt: null });
    renderProfile();

    expect(await screen.findByText("Left")).toBeTruthy();
    expect(getMemberProfile).toHaveBeenCalledWith("m-left");
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));
    fireEvent.click(await screen.findByRole("button", { name: "Restore" }));

    await waitFor(() => expect(restoreMember).toHaveBeenCalledWith("m-left"));
    await waitFor(() => expect(screen.queryByText("Left")).toBeNull());
  });
});
