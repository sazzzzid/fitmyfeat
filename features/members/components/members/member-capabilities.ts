import type { MembershipActionName } from "@/features/members/components/memberships/membership-actions";
import type { MemberCapabilities } from "@/lib/session/member-capabilities";

const MANAGE_ACTIONS = new Set<MembershipActionName>([
  "renew",
  "switch",
  "freeze",
  "unfreeze",
  "leave",
  "restore",
]);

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
