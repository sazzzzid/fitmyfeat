"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeyRoots } from "@/lib/api/query-key-roots";
import { createSettlement, markSubscriptionFailed, refundPlatformCharge } from "@/features/platform-finance/api/platform-finance.fetchers";
import { platformFinanceKeys } from "@/features/platform-finance/api/platform-finance.keys";
import type { PlatformCharge } from "@/features/platform-finance/types/platform-finance";
import type { ChargeFilter } from "@/features/platform-finance/lib/finance-model";
import { collectedPlatformPaymentsQuery, platformPaymentsQuery, platformReportQuery, settlementsQuery } from "@/features/platform-finance/api/platform-finance.queries";

export function usePlatformReport(from: string, to: string, enabled = true) {
  return useQuery({ ...platformReportQuery(from, to), enabled });
}

export function usePlatformPayments(status: ChargeFilter, from: string, to: string, gymId: string, cursor: string) {
  return useQuery(platformPaymentsQuery(status, from, to, gymId, cursor));
}

export function useSettlements() {
  return useQuery(settlementsQuery());
}

export function useCollectedPlatformPayments(status: ChargeFilter, from: string, to: string, enabled: boolean) {
  return useQuery({ ...collectedPlatformPaymentsQuery(status, from, to), enabled });
}

// Mutation hooks. Each one awaits its invalidations, then calls `onSuccess`, as the screens did.

export function useCreateSettlement(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (value: string) => createSettlement(value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: platformFinanceKeys.platformFinance });
      options.onSuccess?.();
    },
  });
}

export function useRefundPlatformCharge(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (target: PlatformCharge) => refundPlatformCharge(target.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: platformFinanceKeys.platformFinance });
      options.onSuccess?.();
    },
  });
}

/** Records a failed charge for a subscription. Refreshes the subscriptions, then platform finance. */
export function useMarkSubscriptionFailed<T extends { id: string }>(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (target: T) => markSubscriptionFailed(target.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeyRoots.subscriptions });
      await queryClient.invalidateQueries({ queryKey: platformFinanceKeys.platformFinance });
      options.onSuccess?.();
    },
  });
}
