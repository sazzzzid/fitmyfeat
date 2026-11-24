import { ADMIN_NAVIGATION, OWNER_NAVIGATION, type NavItem } from "@/constants/navigation";
import { PERMISSIONS, type GymStatus, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { canAny } from "@/lib/auth/session";
import type { StaffSession } from "@/types/auth";

export type GymNavStatus = GymStatus | "unknown" | "loading" | "error";

export interface NavGroups {
  owner: NavItem[];
  admin: NavItem[];
}

const STAFF_ADMIN_HREFS: ReadonlySet<string> = new Set([ROUTES.ownerStaff, ROUTES.ownerAuditLog]);
const ACTIVE_GYM_HREFS: ReadonlySet<string> = new Set([ROUTES.ownerFinance, ROUTES.ownerCommunications]);

const STAFF_MEMBER_LINKS: readonly NavItem[] = [
  {
    label: "Members",
    href: ROUTES.ownerMembers,
    permissions: [],
  },
  {
    label: "Membership products",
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
 * including a staff title such as accountant. Staff and gym audit links need an active gym
 * when the status is known. Gym finance and communication are shown only while the gym is active.
 */
export function navigationFor(input: {
  permissions: readonly Permission[];
  staff: StaffSession | null;
  gymStatus: GymNavStatus;
}): NavGroups {
  if (input.staff) {
    const allowed = input.staff.view || input.staff.create || input.staff.manage;
    return { owner: allowed ? [...STAFF_MEMBER_LINKS] : [], admin: [] };
  }

  const owner = OWNER_NAVIGATION.filter((item) => {
    if (!canAny(input.permissions, item.permissions)) {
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

export function canReadGymForNav(user: { staff?: StaffSession; permissions: readonly Permission[] }): boolean {
  return user.staff === undefined && user.permissions.includes(PERMISSIONS.MANAGE_GYM_SETUP);
}
