import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MembersTable } from "@/features/members/components/members/members-table";
import { MembershipManagement } from "@/features/members/components/memberships/membership-management";
import { SUSPENDED_PLAN_HINT } from "@/features/members/components/memberships/membership-actions";
import { PERMISSIONS } from "@/constants/permissions";
import type { Member } from "@/features/members/types/member";

const { getMembers, getCurrentUser, getExpiredMemberships } = vi.hoisted(() => ({
  getMembers: vi.fn(),
  getCurrentUser: vi.fn(),
  getExpiredMemberships: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/owner/members",
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@/features/auth/api/auth.fetchers", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/session/session.fetchers", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/features/members/api/members.fetchers", async (importOriginal: () => Promise<typeof import("@/features/members/api/members.fetchers")>) => ({
  ...(await importOriginal()),
  getMembers: (...args: unknown[]) => getMembers(...args),
}));
vi.mock("@/features/members/api/membership-records.fetchers", async (importOriginal: () => Promise<typeof import("@/features/members/api/membership-records.fetchers")>) => ({
  ...(await importOriginal()),
  getExpiredMemberships: () => getExpiredMemberships(),
  getMembershipCancellations: () => Promise.resolve({ cancellations: [] }),
}));

function member(overrides: Partial<Member>): Member {
  return {
    id: "m-1",
    memberCode: "0001",
    fullName: "Asha Rao",
    contact: "9000000000",
    gender: "female",
    notes: null,
    leftAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    accountStatus: "suspended",
    tags: [],
    branchId: null,
    imageValue: null,
    membership: {
      id: "ms-1",
      status: "active",
      productId: "p-1",
      productName: "Monthly",
      price: 1000,
      durationDays: 30,
      currentPeriodStart: "2026-12-01T00:00:00.000Z",
      currentPeriodEnd: "2026-12-30T18:29:59.999Z",
      frozenAt: null,
    },
    ...overrides,
  };
}

function wrap(node: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

function renderTable() {
  return wrap(
    <MembersTable
      filter="current"
      query=""
      account="all"
      tag=""
      capabilities={{ view: true, create: true, manage: true }}
      onEdit={() => undefined}
    />,
  );
}

async function openMenu() {
  fireEvent.click(await screen.findByRole("button", { name: "More actions for Asha Rao" }));
  return screen.findByRole("menu");
}

function isDisabled(element: HTMLElement): boolean {
  return element.hasAttribute("data-disabled") || element.getAttribute("aria-disabled") === "true";
}

beforeEach(() => {
  getMembers.mockReset();
  getExpiredMemberships.mockReset();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "o@gym.test", role: "Gym_Owner", permissions: [PERMISSIONS.MEMBERSHIP_MANAGEMENT, PERMISSIONS.MANAGE_MEMBERS] });
});

describe("suspended member", () => {
  it("disables renew and switch in the row menu and keeps freeze, leave and edit", async () => {
    getMembers.mockResolvedValue({ members: [member({})], nextCursor: null });
    renderTable();
    const menu = await openMenu();

    expect(within(menu).getByText(SUSPENDED_PLAN_HINT)).toBeTruthy();
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Renew" }))).toBe(true);
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Switch" }))).toBe(true);
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Freeze" }))).toBe(false);
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Mark left" }))).toBe(false);
    expect(screen.getByRole("button", { name: "Edit Asha Rao" }).hasAttribute("disabled")).toBe(false);
  });

  it("disables assign for a suspended member with no membership", async () => {
    getMembers.mockResolvedValue({ members: [member({ membership: null })], nextCursor: null });
    renderTable();
    const menu = await openMenu();
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Assign" }))).toBe(true);
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Mark left" }))).toBe(false);
  });

  it("disables unfreeze for a frozen suspended member and keeps leave", async () => {
    const frozen = member({});
    getMembers.mockResolvedValue({
      members: [{ ...frozen, membership: { ...frozen.membership!, status: "frozen", frozenAt: "2026-12-10T00:00:00.000Z" } }],
      nextCursor: null,
    });
    renderTable();
    const menu = await openMenu();
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Unfreeze" }))).toBe(true);
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Mark left" }))).toBe(false);
  });

  it("does not block an inactive member", async () => {
    getMembers.mockResolvedValue({ members: [member({ accountStatus: "inactive" })], nextCursor: null });
    renderTable();
    const menu = await openMenu();
    expect(within(menu).queryByText(SUSPENDED_PLAN_HINT)).toBeNull();
    expect(isDisabled(within(menu).getByRole("menuitem", { name: "Renew" }))).toBe(false);
  });

  it("disables renew, extend, upgrade and downgrade on an expired suspended membership", async () => {
    getExpiredMemberships.mockResolvedValue({
      memberships: [
        { memberId: "m-1", fullName: "Asha Rao", contact: null, productName: "Monthly", currentPeriodEnd: "2026-12-01T18:29:59.999Z", accountStatus: "suspended" },
      ],
    });
    wrap(<MembershipManagement />);

    expect(await screen.findByText(SUSPENDED_PLAN_HINT)).toBeTruthy();
    for (const name of ["renew", "extend", "upgrade", "downgrade"]) {
      expect(screen.getByRole("button", { name }).hasAttribute("disabled")).toBe(true);
    }
  });
});
