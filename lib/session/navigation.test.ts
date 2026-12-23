import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLES, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { activeNavHref, navigationFor, resolveGymNavStatus } from "@/lib/session/navigation";
import type { StaffSession } from "@/lib/session/types";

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

function labels(items: readonly { label: string }[]): string[] {
  return items.map((item) => item.label);
}

const STAFF_LINKS = ["Members", "Attendance", "Membership Management", "Leads & CRM", "Feedback & Support", "Membership Plans", "Reports & Analytics"];
const STAFF_LINKS_WITHOUT_REPORTS = ["Members", "Attendance", "Membership Management", "Leads & CRM", "Feedback & Support", "Membership Plans"];

describe("navigationFor", () => {
  it("shows a staff member only the member links when any flag is on", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.MANAGE_ROLES],
      staff: staff({ view: true, create: false, manage: false }),
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(STAFF_LINKS);
    expect(nav.admin).toEqual([]);
    expect(labels(navigationFor({
      permissions: [],
      staff: staff({ view: false, create: false, manage: true }),
      gymStatus: "active",
    }).owner)).toEqual(STAFF_LINKS_WITHOUT_REPORTS);
  });

  it("hides every member link when the staff account is disabled", () => {
    const nav = navigationFor({
      permissions: ownerPermissions,
      staff: { ...staff({ view: true, create: true, manage: true }), disabled: true },
      gymStatus: "active",
    });
    expect(nav.owner).toEqual([]);
    expect(nav.admin).toEqual([]);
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
      expect(labels(nav.owner)).not.toContain("Staff & Trainers");
      expect(labels(nav.owner)).not.toContain("Audit Log");
      expect(labels(nav.owner)).toContain("Members");
    },
  );

  it("shows staff admin links for an active gym and when the gym cannot be read", () => {
    for (const gymStatus of ["active", "unknown"] as const) {
      const nav = navigationFor({
        permissions: [PERMISSIONS.MANAGE_STAFF, PERMISSIONS.AUDIT_LOG],
        staff: null,
        gymStatus,
      });
      expect(labels(nav.owner)).toEqual(["Staff & Trainers", "Audit Log"]);
    }
  });

  it("hides gym screens for a gym owner who has not created a gym", () => {
    const nav = navigationFor({
      permissions: [
        PERMISSIONS.MANAGE_MEMBERS,
        PERMISSIONS.MANAGE_GYM_MARKETPLACE,
        PERMISSIONS.MANAGE_STAFF,
        PERMISSIONS.MANAGE_GYM_FINANCE,
      ],
      staff: null,
      gymStatus: "error",
      role: ROLES.GYM_OWNER,
    });
    expect(labels(nav.owner)).toEqual(["Dashboard", "Subscription", "Profile"]);
  });

  it("uses the super admin menu", () => {
    const nav = navigationFor({
      permissions: Object.values(PERMISSIONS),
      staff: null,
      gymStatus: "unknown",
      role: ROLES.SUPER_ADMIN,
    });
    expect(labels(nav.owner)).toEqual(["Marketplace"]);
    expect(labels(nav.admin)).toEqual([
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
    ]);
  });

  it("gives a custom admin role the same menu as the super admin, filtered by permission", () => {
    const custom = navigationFor({
      permissions: [PERMISSIONS.MANAGE_USERS, PERMISSIONS.REVIEW_GYMS],
      staff: null,
      gymStatus: "unknown",
      role: "Support_Lead",
    });
    const superAdmin = navigationFor({
      permissions: [PERMISSIONS.MANAGE_USERS, PERMISSIONS.REVIEW_GYMS],
      staff: null,
      gymStatus: "unknown",
      role: ROLES.SUPER_ADMIN,
    });
    expect(labels(custom.admin)).toEqual(labels(superAdmin.admin));
    expect(labels(custom.admin)).toContain("Users & Owners");
    expect(labels(custom.admin)).not.toContain("Gym owners");
  });

  it("shows template and audit links only with manage_roles", () => {
    const allowed = navigationFor({
      permissions: [PERMISSIONS.MANAGE_ROLES],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(allowed.admin)).toEqual([
      "Roles & Permissions",
      "Role Templates",
      "Platform Settings",
      "Audit & Security",
    ]);
    const denied = navigationFor({
      permissions: [PERMISSIONS.VIEW_DASHBOARD],
      staff: null,
      gymStatus: "unknown",
    });
    expect(labels(denied.admin)).toEqual(["Overview", "Operations", "Technical Monitoring", "Audit & Security"]);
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

  it("shows subscription for a gym owner even without the subscription permission", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_MEMBERS],
      staff: null,
      gymStatus: "active",
      role: ROLES.GYM_OWNER,
    });
    expect(labels(nav.owner)).toContain("Subscription");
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
    expect(labels(nav.owner)).toEqual(STAFF_LINKS);
    expect(nav.admin).toEqual([]);
  });

  it("shows member links when the caller can view members", () => {
    const owner = navigationFor({
      permissions: [PERMISSIONS.MANAGE_MEMBERS],
      staff: null,
      gymStatus: "pending",
    });
    expect(labels(owner.owner)).toEqual(["Members"]);
    const creator = navigationFor({
      permissions: [],
      staff: staff({ view: false, create: true, manage: false }),
      gymStatus: "active",
    });
    expect(labels(creator.owner)).not.toContain("Reports & Analytics");
  });

  it("lists the dashboard first and one combined profile entry", () => {
    const nav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM, PERMISSIONS.MANAGE_OWNER_PROFILE],
      staff: null,
      gymStatus: "active",
    });
    expect(labels(nav.owner)).toEqual(["Dashboard", "Profile"]);
    expect(nav.owner.map((item) => item.href)).toEqual([
      ROUTES.ownerDashboard,
      ROUTES.ownerProfile,
    ]);
  });

  it("hides website management until the gym is active", () => {
    const pending = navigationFor({
      permissions: [PERMISSIONS.GYM_WEBSITE, PERMISSIONS.MANAGE_GYM_SETUP],
      staff: null,
      gymStatus: "pending",
    });
    expect(labels(pending.owner)).toEqual(["Dashboard", "Profile"]);
    expect(labels(pending.owner)).not.toContain("Website Management");
    const active = navigationFor({
      permissions: [PERMISSIONS.GYM_WEBSITE],
      staff: null,
      gymStatus: "active",
    });
    expect(labels(active.owner)).toContain("Website Management");
  });

  it("shows gym settings only with the gym settings permission", () => {
    const setup = navigationFor({ permissions: [PERMISSIONS.GYM_SETTINGS], staff: null, gymStatus: "unknown" });
    expect(labels(setup.owner)).toContain("Gym Settings");
    const profile = navigationFor({ permissions: [PERMISSIONS.MANAGE_OWNER_PROFILE], staff: null, gymStatus: "unknown" });
    expect(labels(profile.owner)).toEqual(["Profile"]);
    expect(labels(profile.owner)).not.toContain("Gym Settings");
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
    expect(labels(pending.owner)).not.toContain("Marketing");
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
    expect(labels(nav.owner)).toEqual(STAFF_LINKS);
    expect(nav.admin).toEqual([]);
  });

  it("keeps marketplace in a dropdown and shows both consoles only when both permissions are present", () => {
    const owner = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_MARKETPLACE],
      staff: null,
      gymStatus: "pending",
      role: ROLES.GYM_OWNER,
    });
    expect(labels(owner.owner)).toEqual(["Dashboard", "Marketplace", "Subscription", "Profile"]);
    expect(owner.owner.find((item) => item.label === "Marketplace")?.children?.map((child) => child.label)).toEqual([
      "Overview",
      "Products",
      "Inventory Management",
      "Reservations",
      "Payment Verification",
      "Pickup Management",
      "Product Requests",
      "Cancellations & Refunds",
      "Customer Complaints",
      "Payment Settings (UPI)",
      "Reports & Analytics",
      "Notifications",
      "Audit Log",
      "Marketplace Settings",
    ]);
    expect(owner.admin).toEqual([]);

    const admin = navigationFor({
      permissions: [PERMISSIONS.MANAGE_MARKETPLACE],
      staff: null,
      gymStatus: "unknown",
      role: ROLES.SUPER_ADMIN,
    });
    expect(admin.owner).toEqual([]);
    expect(labels(admin.admin)).toEqual(["Marketplace"]);
    expect(admin.admin[0]?.children?.map((child) => child.label)).toEqual([
      "Overview",
      "Gym Access",
      "Categories",
      "Product Moderation",
      "Payment Reviews",
      "Marketplace Policies",
      "Complaints",
      "Add-on Management",
      "Notifications",
      "History",
      "Audit Log",
      "Marketplace Settings",
    ]);

    const both = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_MARKETPLACE, PERMISSIONS.MANAGE_MARKETPLACE],
      staff: null,
      gymStatus: "pending",
      role: ROLES.GYM_OWNER,
    });
    expect(labels(both.owner)).toEqual(["Dashboard", "Marketplace", "Subscription", "Profile"]);
    expect(labels(both.admin)).toEqual(["Marketplace"]);

    const staffNav = navigationFor({
      permissions: [PERMISSIONS.MANAGE_GYM_MARKETPLACE, PERMISSIONS.MANAGE_MARKETPLACE],
      staff: staff({ view: true, create: false, manage: false }),
      gymStatus: "active",
    });
    expect(labels(staffNav.owner)).not.toContain("Marketplace");
    expect(staffNav.admin).toEqual([]);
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

describe("activeNavHref", () => {
  const admin = [
    { href: ROUTES.admin },
    { href: ROUTES.adminOrganizations },
    { href: ROUTES.adminUsers },
    { href: ROUTES.adminOwners },
  ];

  it("keeps the parent item selected on a deep route", () => {
    expect(activeNavHref("/admin/organizations/cf570c9f-e139-4207-8705-51de6bad5cb6", admin)).toBe(ROUTES.adminOrganizations);
    expect(activeNavHref(ROUTES.adminOrganizationNew, admin)).toBe(ROUTES.adminOrganizations);
    expect(activeNavHref("/owner/members/abc", [{ href: ROUTES.ownerDashboard }, { href: ROUTES.ownerMembers }])).toBe(ROUTES.ownerMembers);
  });

  it("prefers the most specific item", () => {
    expect(activeNavHref(ROUTES.adminOwnerNew, admin)).toBe(ROUTES.adminOwners);
    expect(activeNavHref("/admin/users/abc", admin)).toBe(ROUTES.adminUsers);
  });

  it("selects the dashboard only on its own page", () => {
    expect(activeNavHref(ROUTES.admin, admin)).toBe(ROUTES.admin);
    expect(activeNavHref("/admin/organizations-old", admin)).toBe(ROUTES.admin);
    expect(activeNavHref("/elsewhere", admin)).toBeNull();
  });

  it("selects the marketplace child rather than the parent group", () => {
    const items = [
      {
        href: ROUTES.adminMarketplace,
        children: [
          { href: ROUTES.adminMarketplaceSettings },
          { href: ROUTES.adminMarketplaceCategories },
        ],
      },
      { href: ROUTES.admin },
    ];
    expect(activeNavHref(ROUTES.adminMarketplaceCategories, items)).toBe(ROUTES.adminMarketplaceCategories);
    expect(activeNavHref(ROUTES.ownerMarketplaceProducts, [
      {
        href: ROUTES.ownerMarketplace,
        children: [
          { href: ROUTES.ownerMarketplace },
          { href: ROUTES.ownerMarketplaceProducts },
        ],
      },
    ])).toBe(ROUTES.ownerMarketplaceProducts);
  });
});
