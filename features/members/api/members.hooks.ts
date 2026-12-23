"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeyRoots } from "@/lib/api/query-key-roots";
import { updateMembershipProduct } from "@/features/members/api/membership-products.fetchers";
import {
  assignMembership,
  freezeMembership,
  leaveMember,
  renewMembership,
  restoreMember,
  switchMembership,
  unfreezeMembership,
} from "@/features/members/api/memberships.fetchers";
import { memberKeys } from "@/features/members/api/members.keys";
import {
  allMembersQuery,
  collectedMembersQuery,
  expiredMembershipsQuery,
  memberHistoryQuery,
  memberPagesQuery,
  memberProfileQuery,
  membershipCancellationsQuery,
  membershipHistoryQuery,
  membershipProductsQuery,
  memberSummaryQuery,
  reservationMembersQuery,
} from "@/features/members/api/members.queries";
import type { MemberListFilter } from "@/features/members/lib/member-filter";
import { toPaymentRequest, type MembershipPaymentValues } from "@/features/members/schemas/membership-payment-schema";
import type { AccountStatus, Member, MembershipPayment } from "@/features/members/types/member";

// Query hooks. `enabled` is passed by the caller so each screen keeps its own gate.

/** Pages of the Members table. */
export function useMemberListPages(filter: MemberListFilter, search: string, accountStatus: AccountStatus | undefined, tag: string) {
  return useInfiniteQuery(memberPagesQuery(filter, search, accountStatus, tag));
}

/** Shares the cache with the Members page, so both read the same lists. */
export function useMemberList(filter: MemberListFilter) {
  return useQuery(collectedMembersQuery(filter));
}

/** Every member row, for pickers that are shown only to users who can view members. */
export function useAllMembers(enabled: boolean) {
  return useQuery({ ...allMembersQuery(), enabled });
}

/** Every member row for the marketplace member pickers. */
export function useReservationMembers() {
  return useQuery(reservationMembersQuery());
}

/** Status counts. Do not derive these from a member list. */
export function useMemberSummary() {
  return useQuery(memberSummaryQuery());
}

export function useMemberProfile(id: string, enabled: boolean) {
  return useQuery({ ...memberProfileQuery(id), enabled });
}

export function useMemberHistory(id: string) {
  return useQuery(memberHistoryQuery(id));
}

export function useMembershipProducts(enabled = true) {
  return useQuery({ ...membershipProductsQuery(), enabled });
}

export function useExpiredMemberships(enabled: boolean) {
  return useQuery({ ...expiredMembershipsQuery(), enabled });
}

export function useMembershipCancellations(enabled: boolean) {
  return useQuery({ ...membershipCancellationsQuery(), enabled });
}

export function useMembershipHistory(memberId: string, enabled: boolean) {
  return useQuery({ ...membershipHistoryQuery(memberId), enabled });
}

// Mutation hooks. Each one invalidates first, then calls `onSuccess`, so the screen's
// toast and close still run after the refetch has been asked for.

/** Assign a first membership, or switch to another product. */
export function useSellMembership(
  mode: "assign" | "switch",
  memberId: string,
  options: { onSuccess?: () => void } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, values }: { productId: string; values: MembershipPaymentValues }) => {
      const body = { productId, ...toPaymentRequest(values) };
      return mode === "switch" ? switchMembership(memberId, body) : assignMembership(memberId, body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: memberKeys.members });
      await queryClient.invalidateQueries({ queryKey: queryKeyRoots.gymFinance });
      options.onSuccess?.();
    },
  });
}

const RUN = {
  freeze: freezeMembership,
  unfreeze: unfreezeMembership,
  leave: leaveMember,
  restore: restoreMember,
} as const;

export type MembershipActionInput =
  | { action: "renew"; payment: MembershipPayment }
  | { action: keyof typeof RUN };

/** Renew, freeze, unfreeze, leave or restore. Renew also refreshes gym finance. */
export function useMembershipAction(
  member: Member | null,
  options: { onSuccess?: (input: MembershipActionInput) => void } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MembershipActionInput) => {
      if (!member) {
        throw new Error("No member selected");
      }
      if (input.action === "renew") {
        return renewMembership(member.id, input.payment);
      }
      return RUN[input.action](member.id);
    },
    onSuccess: async (_member, input) => {
      await queryClient.invalidateQueries({ queryKey: memberKeys.members });
      if (input.action === "renew") {
        await queryClient.invalidateQueries({ queryKey: queryKeyRoots.gymFinance });
      }
      options.onSuccess?.(input);
    },
  });
}

export function useActivateProduct(options: { onSuccess?: () => void; onError?: (error: Error) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => updateMembershipProduct(id, { isActive: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: memberKeys.membershipProducts });
      options.onSuccess?.();
    },
    onError: (error) => {
      options.onError?.(error);
    },
  });
}

export function useDeactivateProduct(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => updateMembershipProduct(id, { isActive: false }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: memberKeys.membershipProducts });
      options.onSuccess?.();
    },
  });
}
