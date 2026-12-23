import { PERMISSIONS, type Permission } from "@/constants/permissions";
import type { StaffSession } from "@/lib/session/types";

export interface MemberCapabilities {
  view: boolean;
  create: boolean;
  manage: boolean;
}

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
