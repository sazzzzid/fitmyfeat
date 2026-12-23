import { PERMISSIONS, ROLES, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { SESSION_BOUNCE_COOKIE, SESSION_BOUNCE_SECONDS } from "@/lib/session/session-bounce";
import { dropLegacyTokens } from "@/lib/session/token";
import type { CurrentUser } from "@/lib/session/types";

/**
 * The live session is the HttpOnly cookie, which only the API can clear (POST /auth/sign-out).
 * This removes tokens that older clients left in storage.
 */
export function clearSession(): void {
  dropLegacyTokens();
}

export function isPublicAuthPath(pathname: string): boolean {
  return (
    pathname === ROUTES.login ||
    pathname === ROUTES.forgotPassword ||
    pathname === ROUTES.resetPassword ||
    pathname === ROUTES.register ||
    pathname === ROUTES.staffDisabled ||
    pathname === ROUTES.enquire ||
    pathname.startsWith("/sites/")
  );
}

let disabledStaffRedirectStarted = false;

/** Opens the disabled screen. Further signed-out redirects must not send them to sign-in. */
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

/**
 * Tells the dashboard layout, for 10 seconds, that this browser has a session. Call it right
 * before leaving a sign-in page for a protected page. See SESSION_BOUNCE_COOKIE.
 */
export function markSessionBounce(): void {
  if (typeof document === "undefined") {
    return;
  }
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_BOUNCE_COOKIE}=1; Max-Age=${SESSION_BOUNCE_SECONDS}; Path=/; SameSite=Lax${secure}`;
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
    return ROUTES.adminPlatformRoles;
  }
  if (user.permissions.includes(PERMISSIONS.REVIEW_GYMS)) {
    return ROUTES.adminPendingReview;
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
