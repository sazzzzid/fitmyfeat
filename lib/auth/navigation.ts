import { hasAnyMemberCapability, memberCapabilities } from "@/components/owner/member-capabilities";
import { ADMIN_NAVIGATION, OWNER_NAVIGATION, SUPER_ADMIN_NAVIGATION, type NavItem } from "@/constants/navigation";
import { PERMISSIONS, ROLES, type GymStatus, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { canAny } from "@/lib/auth/session";
import type { StaffSession } from "@/types/auth";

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
  ROUTES.ownerInventory,
  ROUTES.ownerWebsite,
  ROUTES.ownerMemberApp,
]);

const STAFF_MEMBER_LINKS: readonly NavItem[] = [
  {
    label: "Members",
    href: ROUTES.ownerMembers,
    permissions: [],
  },
  {
    label: "Attendance",
    href: ROUTES.ownerAttendance,
    permissions: [],
  },
  {
    label: "Membership management",
    href: ROUTES.ownerMemberships,
    permissions: [],
  },
  {
    label: "Classes",
    href: ROUTES.ownerClasses,
    permissions: [],
  },
  {
    label: "Workout & Diet",
    href: ROUTES.ownerWorkouts,
    permissions: [],
  },
  {
    label: "Feedback & Support",
    href: ROUTES.ownerSupport,
    permissions: [],
  },
  {
    label: "Leads & CRM",
    href: ROUTES.ownerLeads,
    permissions: [],
  },
  {
    label: "Reports & Analytics",
    href: ROUTES.ownerReports,
    permissions: [],
  },
  {
    label: "Membership Plans",
    href: ROUTES.ownerMembershipProducts,
    permissions: [],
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
    const owner = hasAnyMemberCapability(capabilities)
      ? STAFF_MEMBER_LINKS.filter((item) => capabilities.view || item.href !== ROUTES.ownerReports)
      : [];
    return { owner, admin: [] };
  }

  if (input.role === ROLES.SUPER_ADMIN) {
    return {
      owner: [],
      admin: SUPER_ADMIN_NAVIGATION.filter((item) => canAny(input.permissions, item.permissions)),
    };
  }

  const owner = OWNER_NAVIGATION.filter((item) => {
    const gymOwnerSubscription = item.href === ROUTES.ownerSubscription && input.role === ROLES.GYM_OWNER;
    if (!gymOwnerSubscription && !canAny(input.permissions, item.permissions)) {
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
  const admin = ADMIN_NAVIGATION.filter(
    (item) => canAny(input.permissions, item.permissions) && !ownerLabels.has(item.label),
  );
  return { owner: [...owner], admin: [...admin] };
}

/**
 * The longest item href that equals the path or is a parent of it, so `/admin/organizations/{id}`
 * keeps Organizations selected and Dashboard (`/admin`, `/owner`) is selected only on its own page.
 */
export function activeNavHref(pathname: string, items: readonly Pick<NavItem, "href">[]): string | null {
  let best: string | null = null;
  for (const { href } of items) {
    if ((pathname === href || pathname.startsWith(`${href}/`)) && (best === null || href.length > best.length)) {
      best = href;
    }
  }
  return best;
}

export function canReadGymForNav(user: { staff?: StaffSession; permissions: readonly Permission[] }): boolean {
  return user.staff === undefined && user.permissions.includes(PERMISSIONS.MANAGE_GYM_SETUP);
}
