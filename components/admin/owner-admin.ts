import { newPasswordMessage } from "@/lib/auth/password-rules";
import { isGymEmail } from "@/components/owner/gym-form-schema";
import type { UserAccessAction, UserProfile } from "@/types/user";

const LOGIN_LABELS: Record<string, string> = {
  success: "Success",
  invalid_credentials: "Invalid password",
  disabled: "Disabled",
  locked: "Locked",
};

const HISTORY_LABELS: Record<string, string> = {
  user_created: "Created",
  user_updated: "Updated",
  user_activated: "Activated",
  user_deactivated: "Deactivated",
  user_locked: "Locked",
  user_unlocked: "Unlocked",
  user_reset_requested: "Reset link sent",
  user_verified: "Verified",
  user_unverified: "Verification removed",
  user_role_assigned: "Role assigned",
  user_organization_assigned: "Organization assigned",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ownerCreateMessage(email: string, password: string): string | null {
  if (email.length === 0) {
    return "Email_Address is required";
  }
  if (!isGymEmail(email)) {
    return "Email_Address is not valid";
  }
  return newPasswordMessage(password);
}

export function profileValueMessage(displayName: string, contact: string): string | null {
  if (!isProfileValue(displayName, 100) || !isProfileValue(contact, 254)) {
    return "Display name or contact value is empty or exceeds the maximum length";
  }
  return null;
}

function isProfileValue(value: string, maxLength: number): boolean {
  return value.length >= 1 && value.length <= maxLength && /[^ \t\r\n]/.test(value);
}

export function isOrganizationId(value: string): boolean {
  return UUID.test(value);
}

export function canEditOwnerProfile(role: string): boolean {
  return role === "Gym_Owner";
}

export function canAssignOrganization(profile: Pick<UserProfile, "role" | "organization">): boolean {
  return profile.role === "Gym_Owner" && profile.organization === null;
}

/** Deactivate and lock stay hidden on the signed-in admin's own account. */
export function accessActions(profile: Pick<UserProfile, "id" | "disabledAt" | "lockedAt">, currentUserId: string): UserAccessAction[] {
  const actions: UserAccessAction[] = [];
  const self = profile.id === currentUserId;
  if (profile.disabledAt) {
    actions.push("activate");
  } else if (!self) {
    actions.push("deactivate");
  }
  if (profile.lockedAt) {
    actions.push("unlock");
  } else if (!self) {
    actions.push("lock");
  }
  return actions;
}

export function accessNeedsConfirm(action: UserAccessAction): boolean {
  return action === "deactivate" || action === "lock";
}

export function loginResultLabel(result: string): string {
  return LOGIN_LABELS[result] ?? result;
}

export function userHistoryLabel(action: string): string {
  return HISTORY_LABELS[action] ?? action;
}

/** Password fields are never shown. */
export function userHistoryDetail(detail: Record<string, unknown> | null): string {
  if (!detail) {
    return "";
  }
  if (Array.isArray(detail.fields)) {
    return detail.fields.filter((field): field is string => typeof field === "string" && field !== "password").join(", ");
  }
  if (typeof detail.role === "string") {
    return detail.role;
  }
  if (typeof detail.organizationId === "string") {
    return detail.organizationId;
  }
  return "";
}
