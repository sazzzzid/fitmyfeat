import { queryKeyRoots } from "@/lib/api/query-key-roots";
import type { MemberListFilter } from "@/features/members/lib/member-filter";

export const memberKeys = {
  /** Prefix of every member list. Invalidating this refreshes every filter. */
  members: queryKeyRoots.members,
  membersList: (filter: MemberListFilter, query = "", accountStatus = "", tag = "", cursor = "") =>
    [...queryKeyRoots.members, filter, query.trim(), accountStatus, tag, cursor] as const,
  /** Every member row for one filter. Not a count. */
  membersCollected: (filter: MemberListFilter) => [...queryKeyRoots.members, "collected", filter] as const,
  /** Counts from `GET /members/summary`. Not derived from a member list. */
  membersSummary: [...queryKeyRoots.members, "summary"] as const,
  reservationMembers: [...queryKeyRoots.members, "reservation-picker"] as const,
  memberProfile: (id: string) => [...queryKeyRoots.members, "profile", id] as const,
  memberHistory: (id: string) => [...queryKeyRoots.members, "history", id] as const,
  membershipProducts: queryKeyRoots.membershipProducts,
  expiredMemberships: [...queryKeyRoots.memberships, "expired"] as const,
  membershipCancellations: [...queryKeyRoots.memberships, "cancellations"] as const,
  membershipHistory: (memberId: string) => [...queryKeyRoots.memberships, "history", memberId] as const,
};
