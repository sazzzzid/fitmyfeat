import { PERMISSIONS, ROLES, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { getToken, removeToken, saveToken } from "@/lib/auth/token";
import type { CurrentUser } from "@/types/auth";

export function hasSession(): boolean {
  return getToken() !== null;
}

export function startSession(accessToken: string): void {
  saveToken(accessToken);
}

export function clearSession(): void {
  removeToken();
}

let disabledStaffRedirectStarted = false;

/** Clears the token and opens the disabled screen. Further signed-out redirects must not send them to login. */
export function leaveDisabledStaff(): void {
  if (disabledStaffRedirectStarted) {
    return;
  }
  disabledStaffRedirectStarted = true;
  clearSession();
  if (typeof window !== "undefined" && window.location.pathname !== ROUTES.staffDisabled) {
    window.location.assign(ROUTES.staffDisabled);
  }
}

export function isLeavingDisabledStaff(): boolean {
  return disabledStaffRedirectStarted;
}

export function isStaffDisabled(user: CurrentUser): boolean {
  return user.staff?.disabled === true;
}

/** Staff routing ignores platform permissions. Disabled staff, and staff with no flags, have no page. */
function staffHome(user: CurrentUser): string | null {
  const staff = user.staff;
  if (!staff || staff.disabled) {
    return null;
  }
  if (staff.view || staff.create || staff.manage) {
    return ROUTES.ownerMembers;
  }
  return null;
}

export function homePath(user: CurrentUser): string | null {
  if (user.staff) {
    return staffHome(user);
  }
  if (user.role === ROLES.SUPER_ADMIN || user.permissions.includes(PERMISSIONS.VIEW_DASHBOARD)) {
    return ROUTES.admin;
  }
  if (
    user.role === ROLES.GYM_OWNER ||
    user.permissions.includes(PERMISSIONS.MANAGE_GYM_SETUP) ||
    user.permissions.includes(PERMISSIONS.CREATE_GYM)
  ) {
    return ROUTES.ownerDashboard;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_OWNER_PROFILE)) {
    return ROUTES.ownerProfile;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_USERS)) {
    return ROUTES.adminUsers;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_ROLES)) {
    return ROUTES.adminRoles;
  }
  if (user.permissions.includes(PERMISSIONS.REVIEW_GYMS)) {
    return ROUTES.adminPendingGyms;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_PLANS)) {
    return ROUTES.adminPlans;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_SUBSCRIPTIONS)) {
    return ROUTES.adminSubscriptions;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_GYM_SUBSCRIPTION)) {
    return ROUTES.ownerSubscription;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_MEMBERS)) {
    return ROUTES.ownerMembers;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_STAFF)) {
    return ROUTES.ownerStaff;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_PLATFORM_FINANCE)) {
    return ROUTES.adminFinance;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_GYM_FINANCE)) {
    return ROUTES.ownerFinance;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_MESSAGE_TEMPLATES)) {
    return ROUTES.adminCommunications;
  }
  if (user.permissions.includes(PERMISSIONS.MANAGE_COMMUNICATIONS)) {
    return ROUTES.ownerCommunications;
  }
  return null;
}

export function canAny(permissions: readonly Permission[], required: readonly Permission[]): boolean {
  return required.some((permission) => permissions.includes(permission));
}

/**
 * True when a role or permission change applies to the signed-in user.
 * A missing email or role name never matches.
 */
export function shouldRefreshSession(
  user: { email: string; role: string },
  change: { email?: string; roleName?: string },
): boolean {
  if (change.email !== undefined && change.email === user.email) {
    return true;
  }
  return change.roleName !== undefined && change.roleName === user.role;
}
