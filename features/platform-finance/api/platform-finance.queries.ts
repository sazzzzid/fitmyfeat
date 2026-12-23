import { queryOptions } from "@tanstack/react-query";
import { collectPlatformPayments, getPlatformPayments, getPlatformReport, getSettlements } from "@/features/platform-finance/api/platform-finance.fetchers";
import { platformFinanceKeys } from "@/features/platform-finance/api/platform-finance.keys";
import { ALL_GYMS, type ChargeFilter } from "@/features/platform-finance/lib/finance-model";

export function platformReportQuery(from: string, to: string) {
  return queryOptions({
    queryKey: platformFinanceKeys.platformReport(from, to),
    queryFn: () => getPlatformReport(from, to),
  });
}

export function platformPaymentsQuery(status: ChargeFilter, from: string, to: string, gymId: string, cursor: string) {
  return queryOptions({
    queryKey: platformFinanceKeys.platformPayments(status, from, to, gymId, cursor),
    queryFn: () =>
      getPlatformPayments(
        {
          status: status === "all" ? undefined : status,
          from,
          to,
          gymId: gymId === ALL_GYMS ? undefined : gymId,
        },
        cursor,
      ),
  });
}

export function settlementsQuery() {
  return queryOptions({
    queryKey: platformFinanceKeys.platformSettlements,
    queryFn: getSettlements,
  });
}

export function collectedPlatformPaymentsQuery(status: ChargeFilter, from: string, to: string) {
  return queryOptions({
    queryKey: platformFinanceKeys.platformPaymentsCollected(status, from, to),
    queryFn: () =>
      collectPlatformPayments({
        status: status === "all" ? undefined : status,
        from,
        to,
      }),
  });
}
