import { MEMBERSHIP_STATUS, type AccountStatus, type Membership } from "@/features/members/types/member";

export type MembershipActionName = "assign" | "renew" | "switch" | "freeze" | "unfreeze" | "leave" | "restore";

export interface MembershipActionMember {
  leftAt: string | null;
  membership: Pick<Membership, "status"> | null;
}

/**
 * Which buttons a member row shows. This is UX only. The backend rejects a second assign, a renew
 * while frozen, a freeze of anything not in effect, an unfreeze of anything not frozen, membership
 * changes after the member has left, and a second leave or restore. Leaving ends a freeze, so a member who
 * left, or was restored after that, is never offered Unfreeze.
 */
export function membershipActions(member: MembershipActionMember): MembershipActionName[] {
  if (member.leftAt) {
    return ["restore"];
  }
  if (!member.membership) {
    return ["assign", "leave"];
  }
  switch (member.membership.status) {
    case MEMBERSHIP_STATUS.ACTIVE:
    case MEMBERSHIP_STATUS.EXPIRING_SOON:
      return ["renew", "switch", "freeze", "leave"];
    case MEMBERSHIP_STATUS.FROZEN:
      return ["switch", "unfreeze", "leave"];
    case MEMBERSHIP_STATUS.EXPIRED:
      return ["renew", "switch", "leave"];
  }
}

/** Every action that gives a member plan time. Freeze, edit, leave, cancellation and activate are not here. */
export type PlanTimeAction = "assign" | "renew" | "switch" | "upgrade" | "downgrade" | "extend" | "unfreeze";

const PLAN_TIME_ACTIONS: ReadonlySet<string> = new Set<PlanTimeAction>([
  "assign",
  "renew",
  "switch",
  "upgrade",
  "downgrade",
  "extend",
  "unfreeze",
]);

export const SUSPENDED_PLAN_HINT = "Activate this member to change their plan.";

/**
 * The API answers 409 "Member is suspended" to these actions for a suspended account. An inactive account
 * is not blocked. This only disables buttons; a stale row still shows the API message.
 */
export function isPlanActionBlocked(accountStatus: AccountStatus | null | undefined, action: string): boolean {
  return accountStatus === "suspended" && PLAN_TIME_ACTIONS.has(action);
}

