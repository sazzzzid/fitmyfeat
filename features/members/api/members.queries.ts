import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { membersQueryStatus, type MemberListFilter } from "@/features/members/lib/member-filter";
import { getMembershipProducts } from "@/features/members/api/membership-products.fetchers";
import {
  getExpiredMemberships,
  getMembershipCancellations,
  getMembershipHistory,
} from "@/features/members/api/membership-records.fetchers";
import {
  collectMemberPages,
  getMemberHistory,
  getMemberProfile,
  getMembers,
  getMemberSummary,
} from "@/features/members/api/members.fetchers";
import { memberKeys } from "@/features/members/api/members.keys";
import type { AccountStatus } from "@/features/members/types/member";

/** One page at a time for the Members table. `search` is already trimmed. */
export function memberPagesQuery(filter: MemberListFilter, search: string, accountStatus: AccountStatus | undefined, tag: string) {
  return infiniteQueryOptions({
    queryKey: memberKeys.membersList(filter, search, accountStatus ?? "", tag.trim()),
    queryFn: ({ pageParam }) => getMembers(membersQueryStatus(filter), search, { accountStatus, tag }, pageParam),
    initialPageParam: "",
    getNextPageParam: (page) => (typeof page.nextCursor === "string" && page.nextCursor.length > 0 ? page.nextCursor : undefined),
  });
}

/** Every member row for one filter. Shares the cache with the Members page, so both read the same lists. */
export function collectedMembersQuery(filter: MemberListFilter) {
  return queryOptions({
    queryKey: memberKeys.membersCollected(filter),
    queryFn: () => collectMemberPages(membersQueryStatus(filter)),
  });
}

/** Every member row without a status filter, cached under the `["members"]` prefix. */
export function allMembersQuery() {
  return queryOptions({ queryKey: memberKeys.members, queryFn: () => collectMemberPages() });
}

/** Every member row for the marketplace member pickers. */
export function reservationMembersQuery() {
  return queryOptions({ queryKey: memberKeys.reservationMembers, queryFn: () => collectMemberPages() });
}

/** Counts from `GET /members/summary`. Do not derive these from a member list. */
export function memberSummaryQuery() {
  return queryOptions({ queryKey: memberKeys.membersSummary, queryFn: getMemberSummary });
}

export function memberProfileQuery(id: string) {
  return queryOptions({ queryKey: memberKeys.memberProfile(id), queryFn: () => getMemberProfile(id) });
}

export function memberHistoryQuery(id: string) {
  return queryOptions({ queryKey: memberKeys.memberHistory(id), queryFn: () => getMemberHistory(id) });
}

export function membershipProductsQuery() {
  return queryOptions({ queryKey: memberKeys.membershipProducts, queryFn: getMembershipProducts });
}

export function expiredMembershipsQuery() {
  return queryOptions({ queryKey: memberKeys.expiredMemberships, queryFn: getExpiredMemberships });
}

export function membershipCancellationsQuery() {
  return queryOptions({ queryKey: memberKeys.membershipCancellations, queryFn: getMembershipCancellations });
}

export function membershipHistoryQuery(memberId: string) {
  return queryOptions({ queryKey: memberKeys.membershipHistory(memberId), queryFn: () => getMembershipHistory(memberId) });
}
