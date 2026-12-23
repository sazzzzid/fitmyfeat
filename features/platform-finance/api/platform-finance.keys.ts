import { queryKeyRoots } from "@/lib/api/query-key-roots";
import type { ChargeStatus } from "@/features/platform-finance/types/platform-finance";

export const platformFinanceKeys = {
  /** Prefix of every platform finance query. */
  platformFinance: queryKeyRoots.platformFinance,
  platformPayments: (status: ChargeStatus | "all", from: string, to: string, gymId: string, cursor = "") =>
    [...queryKeyRoots.platformFinance, "payments", status, from, to, gymId, cursor] as const,
  platformPaymentsCollected: (status: ChargeStatus | "all", from: string, to: string) =>
    [...queryKeyRoots.platformFinance, "payments", "collected", status, from, to] as const,
  platformSettlements: [...queryKeyRoots.platformFinance, "settlements"] as const,
  platformReport: (from: string, to: string) => [...queryKeyRoots.platformFinance, "report", from, to] as const,
};
