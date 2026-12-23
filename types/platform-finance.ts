// Platform charges, settlements and the platform report. Goes to features/platform-finance in Phase 5.
export const CHARGE_STATUSES = ["paid", "failed", "refunded"] as const;
export type ChargeStatus = (typeof CHARGE_STATUSES)[number];

/** Platform charge amounts are rupees. `500` is ₹500. */
export interface PlatformCharge {
  id: string;
  gymId: string;
  gymName: string | null;
  subscriptionId: string;
  planName: string;
  amount: number;
  commissionPercent: number;
  commission: number;
  status: ChargeStatus;
  recordedAt: string;
  refundedAt: string | null;
}

export interface PlatformPaymentsResponse {
  payments: PlatformCharge[];
  nextCursor?: string | null;
}

export interface Settlement {
  id: string;
  month: string;
  amount: number;
  settledAt: string;
}

export interface SettlementsResponse {
  settlements: Settlement[];
}

export interface CreateSettlementRequest {
  month: string;
}

export interface PlatformReport {
  revenue: number;
  refunded: number;
  commission: number;
  failed: number;
  failedCount: number;
  net: number;
}
