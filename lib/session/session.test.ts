import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLES, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { homePath, isStaffDisabled, shouldRefreshSession } from "@/lib/session/session";
import type { CurrentUser, StaffSession } from "@/lib/session/types";

function user(role: string, permissions: Permission[] = [], staff?: StaffSession): CurrentUser {
  return { id: "user-1", email: "user@example.com", role, permissions, ...(staff ? { staff } : {}) };
}

function staffSession(flags: Pick<StaffSession, "view" | "create" | "manage" | "disabled">): StaffSession {
  return {
    gymId: "gym-1",
    title: "trainer",
    template: "Staff",
    ...flags,
  };
}

describe("homePath", () => {
  it("sends Super_Admin to the admin dashboard", () => {
    expect(homePath(user(ROLES.SUPER_ADMIN))).toBe(ROUTES.admin);
  });

  it("sends Gym_Owner to the owner dashboard", () => {
    expect(homePath(user(ROLES.GYM_OWNER))).toBe(ROUTES.ownerDashboard);
  });

  it.each([
    [PERMISSIONS.VIEW_DASHBOARD, ROUTES.admin],
    [PERMISSIONS.MANAGE_GYM_SETUP, ROUTES.ownerDashboard],
    [PERMISSIONS.CREATE_GYM, ROUTES.ownerDashboard],
    [PERMISSIONS.MANAGE_OWNER_PROFILE, ROUTES.ownerProfile],
    [PERMISSIONS.MANAGE_USERS, ROUTES.adminUsers],
    [PERMISSIONS.MANAGE_ROLES, ROUTES.adminPlatformRoles],
    [PERMISSIONS.REVIEW_GYMS, ROUTES.adminPendingReview],
  ])("sends a custom role with only %s to %s", (permission, route) => {
    expect(homePath(user("Custom", [permission]))).toBe(route);
  });

  it.each([
    [PERMISSIONS.MANAGE_PLANS, ROUTES.adminPlans],
    [PERMISSIONS.MANAGE_SUBSCRIPTIONS, ROUTES.adminSubscriptions],
    [PERMISSIONS.MANAGE_GYM_SUBSCRIPTION, ROUTES.ownerSubscription],
    [PERMISSIONS.MANAGE_MEMBERS, ROUTES.ownerMembers],
  ])(
    "sends a custom role with only the Phase 2 permission %s to %s",
    (permission, route) => {
      expect(homePath(user("Custom", [permission]))).toBe(route);
    },
  );

  it("keeps Phase 1 routing ahead of Phase 2 fallbacks", () => {
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_PLANS, PERMISSIONS.REVIEW_GYMS]))).toBe(
      ROUTES.adminPendingReview,
    );
  });
  it("keeps earlier fallbacks ahead of manage_members", () => {
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_MEMBERS, PERMISSIONS.MANAGE_GYM_SUBSCRIPTION]))).toBe(
      ROUTES.ownerSubscription,
    );
  });

  it("returns null for a custom role with no permissions", () => {
    expect(homePath(user("Custom"))).toBeNull();
  });

  it("sends a staff member with any flag to members and ignores platform permissions", () => {
    const dashboard = [PERMISSIONS.VIEW_DASHBOARD];
    expect(homePath(user(ROLES.GYM_STAFF, dashboard, staffSession({ view: true, create: false, manage: false, disabled: false })))).toBe(ROUTES.ownerMembers);
    expect(homePath(user(ROLES.GYM_STAFF, [], staffSession({ view: false, create: true, manage: false, disabled: false })))).toBe(ROUTES.ownerMembers);
    expect(homePath(user(ROLES.GYM_STAFF, [], staffSession({ view: false, create: false, manage: true, disabled: false })))).toBe(ROUTES.ownerMembers);
  });

  it("returns null for staff with no flags and for a disabled staff account", () => {
    const none = staffSession({ view: false, create: false, manage: false, disabled: false });
    const disabled = staffSession({ view: true, create: true, manage: true, disabled: true });
    expect(homePath(user(ROLES.GYM_STAFF, [], none))).toBeNull();
    expect(homePath(user(ROLES.GYM_STAFF, [PERMISSIONS.VIEW_DASHBOARD], disabled))).toBeNull();
    expect(isStaffDisabled(user(ROLES.GYM_STAFF, [], disabled))).toBe(true);
    expect(isStaffDisabled(user(ROLES.GYM_OWNER))).toBe(false);
  });

  it("sends a non-staff user with only manage_staff to the staff page", () => {
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_STAFF]))).toBe(ROUTES.ownerStaff);
  });

  it("sends finance permissions to the finance pages, after earlier homes", () => {
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_PLATFORM_FINANCE]))).toBe(ROUTES.adminFinance);
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_GYM_FINANCE]))).toBe(ROUTES.ownerFinance);
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_STAFF, PERMISSIONS.MANAGE_GYM_FINANCE]))).toBe(
      ROUTES.ownerStaff,
    );
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_MESSAGE_TEMPLATES]))).toBe(ROUTES.adminCommunications);
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_COMMUNICATIONS]))).toBe(ROUTES.ownerCommunications);
    expect(homePath(user("Custom", [PERMISSIONS.MANAGE_GYM_FINANCE, PERMISSIONS.MANAGE_COMMUNICATIONS]))).toBe(
      ROUTES.ownerFinance,
    );
  });

  it("sends a staff accountant to members even with finance permissions", () => {
    const accountant = staffSession({ view: true, create: false, manage: false, disabled: false });
    accountant.title = "accountant";
    expect(
      homePath(user(ROLES.GYM_STAFF, [PERMISSIONS.MANAGE_GYM_FINANCE, PERMISSIONS.MANAGE_PLATFORM_FINANCE], accountant)),
    ).toBe(ROUTES.ownerMembers);
  });
});

const signedIn = { email: "owner@gym.test", role: "Gym_Owner" };

describe("shouldRefreshSession", () => {
  it("refreshes when the changed email is the signed-in user", () => {
    expect(shouldRefreshSession(signedIn, { email: "owner@gym.test" })).toBe(true);
  });

  it("does not refresh another user's role change", () => {
    expect(shouldRefreshSession(signedIn, { email: "other@gym.test" })).toBe(false);
  });

  it("refreshes when the changed role is the signed-in role", () => {
    expect(shouldRefreshSession(signedIn, { roleName: "Gym_Owner" })).toBe(true);
  });

  it("does not refresh a different role", () => {
    expect(shouldRefreshSession(signedIn, { roleName: "Front_Desk" })).toBe(false);
  });

  it("does not refresh when the email and role name are missing", () => {
    expect(shouldRefreshSession(signedIn, {})).toBe(false);
  });
});
