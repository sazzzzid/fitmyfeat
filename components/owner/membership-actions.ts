import { MEMBERSHIP_STATUS, type Membership } from "@/types/member";

export type MembershipActionName = "assign" | "renew" | "switch" | "freeze" | "unfreeze" | "leave" | "restore";

export interface MembershipActionMember {
  leftAt: string | null;
  membership: Pick<Membership, "status"> | null;
}

/**
 * Which buttons a member row shows. This is UX only. The backend rejects a second assign, a renew
 * while frozen, a freeze of anything not in effect, an unfreeze of anything not frozen, membership
 * changes after the member has left, and a second leave or restore.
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
