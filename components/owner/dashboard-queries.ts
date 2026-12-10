"use client";

import { useQuery } from "@tanstack/react-query";
import { membersQueryStatus, type MemberListFilter } from "@/components/owner/member-filter";
import { collectGymIncome } from "@/lib/api/finance";
import { collectMemberPages, getMemberSummary } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";

/** Shares the cache with the Members page, so both read the same lists. */
export function useMemberList(filter: MemberListFilter) {
  return useQuery({
    queryKey: queryKeys.membersCollected(filter),
    queryFn: () => collectMemberPages(membersQueryStatus(filter)),
  });
}

/** Status counts. Do not derive these from a member list. */
export function useMemberSummary() {
  return useQuery({ queryKey: queryKeys.membersSummary, queryFn: getMemberSummary });
}

/** Only for a Gym Owner with `manage_gym_finance`. Used to count membership events, never to show amounts. */
export function useMembershipPayments(enabled: boolean) {
  return useQuery({ queryKey: queryKeys.gymIncome, queryFn: () => collectGymIncome(), enabled });
}
