import { describe, expect, it } from "vitest";
import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { navigationFor, resolveGymNavStatus } from "@/lib/auth/navigation";
import type { StaffSession } from "@/types/auth";

const ownerPermissions: Permission[] = [
  PERMISSIONS.MANAGE_GYM_SETUP,
  PERMISSIONS.CREATE_GYM,
  PERMISSIONS.MANAGE_OWNER_PROFILE,
  PERMISSIONS.MANAGE_GYM_SUBSCRIPTION,
  PERMISSIONS.MANAGE_MEMBERS,
  PERMISSIONS.MANAGE_STAFF,
];

function staff(flags: Pick<StaffSession, "view" | "create" | "manage">): StaffSession {
  return {
    gymId: "gym-1",
    title: "reception",
    template: "Staff",
    disabled: false,
    ...flags,
  };
}

function labels(items: { label: string }[]): string[] {
  return items.map((item) => item.label);
}

describe("navigationFor", () => {
  it("shows a staff member only the member links when any flag is on", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.MANAGE_ROLES],
      staff: staff({ view: true, create: false, manage: false }),
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(["Members", "Membership products"]);
    expect(nav.admin).toEqual([]);
    expect(labels(navigationFor({
      permissions: [],
      staff: staff({ view: false, create: false, manage: true }),
      gymStatus: "active",
    }).owner)).toEqual(["Members", "Membership products"]);
  });

  it("hides member links when every staff flag is off", () => {
    const nav = navigationFor({
      permissions: ownerPermissions,
      staff: staff({ view: false, create: false, manage: false }),
      gymStatus: "active",
    });
    expect(nav.owner).toEqual([]);
    expect(nav.admin).toEqual([]);
  });

  it.each(["pending", "setup_in_progress", "loading", "error"] as const)(
    "hides staff admin links while the gym status is %s",
    (gymStatus) => {
      const nav = navigationFor({ permissions: ownerPermissions, staff: null, gymStatus });
      expect(labels(nav.owner)).not.toContain("Staff");
      expect(labels(nav.owner)).not.toContain("Audit log");
      expect(labels(nav.owner)).toContain("Members");
    },
  );

  it("shows staff admin links for an active gym and when the gym cannot be read", () => {
    for (const gymStatus of ["active", "unknown"] as const) {
      const nav = navigationFor({ permissions: [PERMISSIONS.MANAGE_STAFF], staff: null, gymStatus });
      expect(labels(nav.owner)).toEqual(["Staff", "Audit log"]);
    }
  });

  it("shows template and audit links only with manage_roles", () => {
    const allowed = navigationFor({
      permissions: [PERMISSIONS.MANAGE_ROLES],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(allowed.admin)).toEqual(["Roles", "Role templates", "Audit log"]);
    const denied = navigationFor({
      permissions: [PERMISSIONS.VIEW_DASHBOARD],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(denied.admin)).toEqual(["Dashboard"]);
    expect(denied.admin.map((item) => item.href)).not.toContain(ROUTES.adminRoleTemplates);
  });

  it("shows platform finance only with manage_platform_finance", () => {
    const allowed = navigationFor({
      permissions: [PERMISSIONS.MANAGE_PLATFORM_FINANCE],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(allowed.admin)).toEqual(["Finance"]);
    const denied = navigationFor({
      permissions: [PERMISSIONS.MANAGE_SUBSCRIPTIONS],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(denied.admin)).not.toContain("Finance");
  });

  it("shows gym finance only for an active gym", () => {
    const active = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_FINANCE],
      staff: null,
      gymStatus: "active",
    });
    expect(labels(active.owner)).toEqual(["Finance"]);
  });

  it.each(["pending", "setup_in_progress", "loading", "error", "unknown"] as const)(
    "hides gym finance while the gym status is %s",
    (gymStatus) => {
      const nav = navigationFor({
        permissions: [PERMISSIONS.MANAGE_GYM_FINANCE, PERMISSIONS.MANAGE_MEMBERS],
        staff: null,
        gymStatus,
      });
      expect(labels(nav.owner)).not.toContain("Finance");
      expect(labels(nav.owner)).toContain("Members");
    },
  );

  it("hides finance from an accountant, even when finance permissions are on", () => {
    const accountant: StaffSession = {
      gymId: "gym-1",
      title: "accountant",
      template: "Staff",
      view: true,
      create: true,
      manage: true,
      disabled: false,
    };
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_FINANCE, PERMISSIONS.MANAGE_PLATFORM_FINANCE, PERMISSIONS.VIEW_DASHBOARD],
      staff: accountant,
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(["Members", "Membership products"]);
    expect(nav.admin).toEqual([]);
  });

  it("lists the dashboard first and one combined profile entry", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM, PERMISSIONS.MANAGE_OWNER_PROFILE],
      staff: null,
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(["Dashboard", "Profile"]);
    expect(nav.owner.map((item) => item.href)).toEqual([ROUTES.ownerDashboard, ROUTES.ownerProfile]);
  });

  it("shows the profile entry for any one of its three permissions", () => {
    for (const permission of [
      PERMISSIONS.MANAGE_OWNER_PROFILE,
      PERMISSIONS.MANAGE_GYM_SETUP,
      PERMISSIONS.CREATE_GYM,
    ]) {
      const nav = navigationFor({ permissions: [permission], staff: null, gymStatus: "unknown" });
      expect(labels(nav.owner)).toContain("Profile");
    }
  });

  it("shows one Communications item when a role has both communication permissions", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS, PERMISSIONS.MANAGE_MESSAGE_TEMPLATES, PERMISSIONS.MANAGE_GYM_FINANCE, PERMISSIONS.MANAGE_PLATFORM_FINANCE],
      staff: null,
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(["Finance", "Communications"]);
    expect(nav.admin).toEqual([]);
  });

  it("keeps the admin item when the owner item is hidden", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS, PERMISSIONS.MANAGE_MESSAGE_TEMPLATES],
      staff: null,
      gymStatus: "pending",
    });
    expect(labels(nav.owner)).toEqual([]);
    expect(labels(nav.admin)).toEqual(["Communications"]);
  });

  it("shows communications only with manage_message_templates", () => {
    const allowed = navigationFor({
      permissions: [PERMISSIONS.MANAGE_MESSAGE_TEMPLATES],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(allowed.admin)).toEqual(["Communications"]);
    const denied = navigationFor({
      permissions: [PERMISSIONS.MANAGE_PLATFORM_FINANCE],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(denied.admin)).not.toContain("Communications");
  });

  it("shows gym communication only for an active gym", () => {
    const active = navigationFor({
      permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
      staff: null,
      gymStatus: "active",
    });
    expect(labels(active.owner)).toEqual(["Communications"]);
    const pending = navigationFor({
      permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
      staff: null,
      gymStatus: "pending",
    });
    expect(labels(pending.owner)).not.toContain("Communications");
  });

  it("hides communication from an accountant, even with the permission", () => {
    const accountant: StaffSession = {
      gymId: "gym-1",
      title: "accountant",
      template: "Staff",
      view: true,
      create: false,
      manage: false,
      disabled: false,
    };
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS, PERMISSIONS.MANAGE_MESSAGE_TEMPLATES],
      staff: accountant,
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(["Members", "Membership products"]);
    expect(nav.admin).toEqual([]);
  });
});

describe("resolveGymNavStatus", () => {
  it("stays unknown when the user cannot read the gym", () => {
    expect(resolveGymNavStatus(false, { isLoading: true, isError: false, status: null })).toBe("unknown");
  });

  it("reports loading, error, and the gym status", () => {
    expect(resolveGymNavStatus(true, { isLoading: true, isError: false, status: null })).toBe("loading");
    expect(resolveGymNavStatus(true, { isLoading: false, isError: true, status: null })).toBe("error");
    expect(resolveGymNavStatus(true, { isLoading: false, isError: false, status: "active" })).toBe("active");
  });
});
