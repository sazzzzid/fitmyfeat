import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLES, type Permission } from "@/constants/permissions";
import { navigationFor, type GymNavStatus } from "@/lib/session/navigation";
import type { StaffSession } from "@/lib/session/types";

/**
 * Sidebar labels per role. Platform role permissions are the backend seeds in
 * fitmyfeat-backend/src/platform/access-control/role-access.ts.
 */
const SEEDED: Record<string, Permission[]> = {
  [ROLES.SUPER_ADMIN]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_ROLES,
    PERMISSIONS.REVIEW_GYMS,
    PERMISSIONS.MANAGE_PLANS,
    PERMISSIONS.MANAGE_SUBSCRIPTIONS,
    PERMISSIONS.MANAGE_PLATFORM_FINANCE,
    PERMISSIONS.MANAGE_MESSAGE_TEMPLATES,
    PERMISSIONS.MANAGE_MARKETPLACE,
  ],
  Platform_Admin: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.REVIEW_GYMS,
    PERMISSIONS.MANAGE_PLANS,
    PERMISSIONS.MANAGE_SUBSCRIPTIONS,
    PERMISSIONS.MANAGE_PLATFORM_FINANCE,
    PERMISSIONS.MANAGE_MESSAGE_TEMPLATES,
  ],
  Support_Admin: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.REVIEW_GYMS, PERMISSIONS.MANAGE_USERS],
  Read_Only_Admin: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.VIEW_PLANS],
  Gym_Reviewer: [PERMISSIONS.REVIEW_GYMS],
};

const OWNER_PERMISSIONS: Permission[] = [
  PERMISSIONS.CREATE_GYM,
  PERMISSIONS.MANAGE_OWNER_PROFILE,
  PERMISSIONS.MANAGE_GYM_SETUP,
  PERMISSIONS.VIEW_PLANS,
  PERMISSIONS.MANAGE_GYM_SUBSCRIPTION,
  PERMISSIONS.MANAGE_MEMBERS,
  PERMISSIONS.MANAGE_STAFF,
  PERMISSIONS.MANAGE_GYM_FINANCE,
  PERMISSIONS.MANAGE_COMMUNICATIONS,
  PERMISSIONS.MANAGE_GYM_MARKETPLACE,
  PERMISSIONS.ATTENDANCE,
  PERMISSIONS.MEMBERSHIP_MANAGEMENT,
  PERMISSIONS.LEADS,
  PERMISSIONS.MEMBER_SUPPORT,
  PERMISSIONS.MEMBERSHIP_PLANS,
  PERMISSIONS.MARKETING,
  PERMISSIONS.GYM_WEBSITE,
  PERMISSIONS.REPORTS,
  PERMISSIONS.GYM_SETTINGS,
  PERMISSIONS.AUDIT_LOG,
];

function labels(input: { role: string; permissions: Permission[]; gymStatus?: GymNavStatus; staff?: StaffSession }) {
  const navigation = navigationFor({
    role: input.role,
    permissions: input.permissions,
    staff: input.staff ?? null,
    gymStatus: input.gymStatus ?? "unknown",
  });
  return { owner: navigation.owner.map((item) => item.label), admin: navigation.admin.map((item) => item.label) };
}

function staff(flags: Pick<StaffSession, "view" | "create" | "manage" | "disabled">): StaffSession {
  return { gymId: "gym-1", title: "reception", template: "Staff", ...flags };
}

describe("sidebar per platform role", () => {
  it("Super_Admin sees every admin section and no owner screens", () => {
    expect(labels({ role: ROLES.SUPER_ADMIN, permissions: SEEDED[ROLES.SUPER_ADMIN]! })).toEqual({
      owner: [],
      admin: [
        "Overview",
        "Operations",
        "Technical Monitoring",
        "Organizations",
        "SaaS Onboarding",
        "Users & Owners",
        "SaaS Plans",
        "Subscriptions",
        "Finance",
        "Marketplace",
        "Domains & Websites",
        "Communications",
        "Support Center",
        "Roles & Permissions",
        "Role Templates",
        "Platform Settings",
        "Audit & Security",
      ],
    });
  });

  it("Platform_Admin has no role, settings, or marketplace screens", () => {
    expect(labels({ role: "Platform_Admin", permissions: SEEDED.Platform_Admin! })).toEqual({
      owner: [],
      admin: [
        "Overview",
        "Operations",
        "Technical Monitoring",
        "Organizations",
        "SaaS Onboarding",
        "Users & Owners",
        "SaaS Plans",
        "Subscriptions",
        "Finance",
        "Domains & Websites",
        "Communications",
        "Support Center",
        "Audit & Security",
      ],
    });
  });

  it("Support_Admin cannot reach Roles & Permissions", () => {
    const nav = labels({ role: "Support_Admin", permissions: SEEDED.Support_Admin! });
    expect(nav).toEqual({
      owner: [],
      admin: [
        "Overview",
        "Operations",
        "Technical Monitoring",
        "Organizations",
        "SaaS Onboarding",
        "Users & Owners",
        "Domains & Websites",
        "Support Center",
        "Audit & Security",
      ],
    });
    expect(nav.admin).not.toContain("Roles & Permissions");
  });

  it("Read_Only_Admin sees the overview screens", () => {
    // view_plans is also an owner Subscription permission, so that owner link shows for this role.
    expect(labels({ role: "Read_Only_Admin", permissions: SEEDED.Read_Only_Admin! })).toEqual({
      owner: ["Subscription"],
      admin: ["Overview", "Operations", "Technical Monitoring", "Audit & Security"],
    });
  });

  it("a custom role with only review_gyms sees the gym review screens", () => {
    expect(labels({ role: "Gym_Reviewer", permissions: SEEDED.Gym_Reviewer! })).toEqual({
      owner: [],
      admin: ["Organizations", "SaaS Onboarding", "Domains & Websites", "Support Center"],
    });
  });
});

describe("sidebar for Gym_Owner by gym status", () => {
  const ALWAYS = ["Dashboard", "Subscription", "Profile"];

  it.each<GymNavStatus>(["loading", "error"])("shows only the setup screens while the gym is %s", (gymStatus) => {
    expect(labels({ role: ROLES.GYM_OWNER, permissions: OWNER_PERMISSIONS, gymStatus })).toEqual({ owner: ALWAYS, admin: [] });
  });

  it.each<GymNavStatus>(["setup_in_progress", "pending"])("hides active-only screens while the gym is %s", (gymStatus) => {
    expect(labels({ role: ROLES.GYM_OWNER, permissions: OWNER_PERMISSIONS, gymStatus }).owner).toEqual([
      "Dashboard",
      "Members",
      "Attendance",
      "Membership Management",
      "Leads & CRM",
      "Feedback & Support",
      "Membership Plans",
      "Marketplace",
      "Subscription",
      "Reports & Analytics",
      "Gym Settings",
      "Profile",
    ]);
  });

  it("shows every owner screen once the gym is active", () => {
    expect(labels({ role: ROLES.GYM_OWNER, permissions: OWNER_PERMISSIONS, gymStatus: "active" })).toEqual({
      owner: [
        "Dashboard",
        "Members",
        "Attendance",
        "Membership Management",
        "Leads & CRM",
        "Staff & Trainers",
        "Feedback & Support",
        "Finance",
        "Membership Plans",
        "Marketplace",
        "Subscription",
        "Communications",
        "Marketing",
        "Website Management",
        "Reports & Analytics",
        "Gym Settings",
        "Audit Log",
        "Profile",
      ],
      admin: [],
    });
  });
});

describe("sidebar for staff by flags", () => {
  const MEMBER_LINKS = [
    "Members",
    "Attendance",
    "Membership Management",
    "Leads & CRM",
    "Feedback & Support",
    "Membership Plans",
  ];

  it("view adds Reports & Analytics and ignores platform permissions", () => {
    const nav = labels({
      role: ROLES.GYM_STAFF,
      permissions: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.MANAGE_ROLES],
      staff: staff({ view: true, create: false, manage: false, disabled: false }),
    });
    expect(nav).toEqual({ owner: [...MEMBER_LINKS, "Reports & Analytics"], admin: [] });
  });

  it.each([
    ["create", { view: false, create: true, manage: false }],
    ["manage", { view: false, create: false, manage: true }],
  ])("%s alone shows the member links without reports", (_flag, flags) => {
    expect(labels({ role: ROLES.GYM_STAFF, permissions: [], staff: staff({ ...flags, disabled: false }) })).toEqual({
      owner: MEMBER_LINKS,
      admin: [],
    });
  });

  it("no flag, or a disabled account, shows nothing", () => {
    expect(labels({ role: ROLES.GYM_STAFF, permissions: [], staff: staff({ view: false, create: false, manage: false, disabled: false }) })).toEqual({
      owner: [],
      admin: [],
    });
    expect(labels({ role: ROLES.GYM_STAFF, permissions: [], staff: staff({ view: true, create: true, manage: true, disabled: true }) })).toEqual({
      owner: [],
      admin: [],
    });
  });
});
