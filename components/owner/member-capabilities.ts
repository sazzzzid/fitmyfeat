import type { MembershipActionName } from "@/components/owner/membership-actions";
import { PERMISSIONS, type Permission } from "@/constants/permissions";
import type { StaffSession } from "@/types/auth";

export interface MemberCapabilities {
  view: boolean;
  create: boolean;
  manage: boolean;
}

const MANAGE_ACTIONS = new Set<MembershipActionName>([
  "renew",
  "switch",
  "freeze",
  "unfreeze",
  "leave",
  "restore",
]);

/**
 * Staff use their own flags. Anyone else uses the screen permission for all three.
 * Members use `manage_members`. The flags are independent of that permission.
 */
export function memberCapabilities(
  user: {
    permissions: readonly Permission[];
    staff?: StaffSession | null;
  },
  screen: Permission = PERMISSIONS.MANAGE_MEMBERS,
): MemberCapabilities {
  if (user.staff) {
    if (user.staff.disabled) {
      return { view: false, create: false, manage: false };
    }
    return {
      view: user.staff.view,
      create: user.staff.create,
      manage: user.staff.manage,
    };
  }
  const allowed = user.permissions.includes(screen);
  return { view: allowed, create: allowed, manage: allowed };
}

export function hasAnyMemberCapability(capabilities: MemberCapabilities): boolean {
  return capabilities.view || capabilities.create || capabilities.manage;
}

export function visibleMembershipActions(
  actions: readonly MembershipActionName[],
  capabilities: MemberCapabilities,
): MembershipActionName[] {
  return actions.filter((action) => {
    if (action === "assign") {
      return capabilities.create;
    }
    return capabilities.manage && MANAGE_ACTIONS.has(action);
  });
}

export function canEditMember(capabilities: MemberCapabilities): boolean {
  return capabilities.manage;
}
