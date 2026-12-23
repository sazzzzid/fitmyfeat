import { hasAnyMemberCapability, memberCapabilities } from "@/lib/session/member-capabilities";
import { ADMIN_NAVIGATION, OWNER_NAVIGATION, type NavItem } from "@/constants/navigation";
import { PERMISSIONS, ROLES, type GymStatus, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { canAny } from "@/lib/session/session";
import type { StaffSession } from "@/lib/session/types";

export type GymNavStatus = GymStatus | "unknown" | "loading" | "error";

export interface NavGroups {
  owner: NavItem[];
  admin: NavItem[];
}

const STAFF_ADMIN_HREFS: ReadonlySet<string> = new Set([
  ROUTES.ownerStaff,
  ROUTES.ownerAuditLog,
]);
const ACTIVE_GYM_HREFS: ReadonlySet<string> = new Set([
  ROUTES.ownerFinance,
  ROUTES.ownerCommunications,
  ROUTES.ownerMarketing,
  ROUTES.ownerWebsite,
]);

const STAFF_MEMBER_LINKS: readonly NavItem[] = [
  {
    label: "Members",
    href: ROUTES.ownerMembers,
    permissions: [],
    section: "Gym Operations",
  },
  {
    label: "Attendance",
    href: ROUTES.ownerAttendance,
    permissions: [],
    section: "Gym Operations",
  },
  {
    label: "Membership Management",
    href: ROUTES.ownerMemberships,
    permissions: [],
    section: "Gym Operations",
  },
  {
    label: "Leads & CRM",
    href: ROUTES.ownerLeads,
    permissions: [],
    section: "Gym Operations",
  },
  {
    label: "Feedback & Support",
    href: ROUTES.ownerSupport,
    permissions: [],
    section: "Gym Operations",
  },
  {
    label: "Membership Plans",
    href: ROUTES.ownerMembershipProducts,
    permissions: [],
    section: "Business Management",
  },
  {
    label: "Reports & Analytics",
    href: ROUTES.ownerReports,
    permissions: [],
    section: "Insights & Administration",
  },
];

export function resolveGymNavStatus(
  canReadGym: boolean,
  gym: { isLoading: boolean; isError: boolean; status: GymStatus | null },
): GymNavStatus {
  if (!canReadGym) {
    return "unknown";
  }
  if (gym.isLoading) {
    return "loading";
  }
  if (gym.isError || gym.status === null) {
    return "error";
  }
  return gym.status;
}

function staffAdminVisible(gymStatus: GymNavStatus): boolean {
  return gymStatus === "active" || gymStatus === "unknown";
}

function ownerHasGym(status: GymNavStatus): boolean {
  return status === "setup_in_progress" || status === "pending" || status === "active";
}

/**
 * Staff with any flag see only the member links. Their platform permissions are ignored,
 * including a staff title such as accountant. Staff and trainer links need an active gym
 * when the status is known. Marketing is shown only while the gym is active.
 */
export function navigationFor(input: {
  permissions: readonly Permission[];
  staff: StaffSession | null;
  gymStatus: GymNavStatus;
  role?: string;
}): NavGroups {
  if (input.staff) {
    const capabilities = memberCapabilities({ permissions: input.permissions, staff: input.staff });
    const links = hasAnyMemberCapability(capabilities)
      ? STAFF_MEMBER_LINKS.filter((item) => capabilities.view || item.href !== ROUTES.ownerReports)
      : [];
    return { owner: links, admin: [] };
  }

  if (input.role === ROLES.SUPER_ADMIN) {
    return {
      owner: ownerMarketplaceItems(input.permissions),
      admin: ADMIN_NAVIGATION.filter((item) => canAny(input.permissions, item.permissions)),
    };
  }

  const owner = OWNER_NAVIGATION.filter((item) => {
    const alwaysForOwner =
      input.role === ROLES.GYM_OWNER &&
      (item.href === ROUTES.ownerDashboard || item.href === ROUTES.ownerSubscription || item.href === ROUTES.ownerProfile);
    if (!alwaysForOwner && !canAny(input.permissions, item.permissions)) {
      return false;
    }
    // Without a gym, GET /auth/me still returns the Gym_Owner role permissions.
    // Those must not open gym screens. Dashboard, Subscription, and Profile stay.
    if (input.role === ROLES.GYM_OWNER && !alwaysForOwner && !ownerHasGym(input.gymStatus)) {
      return false;
    }
    if (ACTIVE_GYM_HREFS.has(item.href)) {
      return input.gymStatus === "active";
    }
    if (STAFF_ADMIN_HREFS.has(item.href)) {
      return staffAdminVisible(input.gymStatus);
    }
    return true;
  });
  // A role can hold owner and admin permissions together. A label already shown in the owner group is not repeated.
  const ownerLabels = new Set<string>(owner.map((item) => item.label));
  const admin = ADMIN_NAVIGATION.filter((item) => {
    if (!canAny(input.permissions, item.permissions)) {
      return false;
    }
    return ("distinct" in item && item.distinct === true) || !ownerLabels.has(item.label);
  });
  return { owner: [...owner], admin: [...admin] };
}

function ownerMarketplaceItems(permissions: readonly Permission[]): NavItem[] {
  return OWNER_NAVIGATION.filter(
    (item) => item.href === ROUTES.ownerMarketplace && canAny(permissions, item.permissions),
  );
}

/**
 * The longest item href that equals the path or is a parent of it, so `/admin/organizations/{id}`
 * keeps Organizations selected and Dashboard (`/admin`, `/owner`) is selected only on its own page.
 * Child links of a dropdown are included, and the longest match wins.
 */
export function activeNavHref(
  pathname: string,
  items: readonly { href: string; children?: readonly { href: string }[] }[],
): string | null {
  let best: string | null = null;
  for (const item of items) {
    const hrefs = [item.href, ...(item.children ?? []).map((child) => child.href)];
    for (const href of hrefs) {
      if ((pathname === href || pathname.startsWith(`${href}/`)) && (best === null || href.length > best.length)) {
        best = href;
      }
    }
  }
  return best;
}

export function canReadGymForNav(user: { staff?: StaffSession; permissions: readonly Permission[] }): boolean {
  return user.staff === undefined && user.permissions.includes(PERMISSIONS.MANAGE_GYM_SETUP);
}
