import type { MarketplaceReservationStatus } from "@/features/marketplace/shared";

export type PickupView = "confirmed" | "awaiting" | "completed";

export type CounterMethod = "cash" | "upi" | "card" | "other";

export type CounterPaymentKind = "advance" | "balance";

export type MembershipCounterStatus = "active" | "expiringSoon" | "frozen" | "expired" | "none";

export interface PickupSummary {
  reservationId: string;
  reservationNumber: string;
  status: MarketplaceReservationStatus;
  memberId: string | null;
  memberName: string | null;
  productName: string | null;
  totalPaise: number;
  advancePaise: number;
  balanceDuePaise: number;
  balancePaidPaise: number;
  readyForHandover: boolean;
}

export interface PickupList {
  pickups: PickupSummary[];
}

export interface PickupSearch {
  matches: PickupSummary[];
}

export interface CounterPayment {
  id: string;
  kind: CounterPaymentKind | string;
  method: CounterMethod | string;
  amountPaise: number;
  note: string | null;
  createdAt: string;
}

export interface CounterAdjustment {
  id: string;
  amountPaise: number;
  reason: string;
  createdAt: string;
}

export interface CounterCard extends PickupSummary {
  memberContact: string | null;
  membershipStatus: MembershipCounterStatus | string;
  branchId: string | null;
  branchName: string | null;
  memberBranchId: string | null;
  memberBranchName: string | null;
  branchChanged: boolean;
  productSku: string | null;
  quantity: number | null;
  remainingPaise: number;
  adjustmentPaise: number;
  balanceOutstandingPaise: number;
  payments: CounterPayment[];
  adjustments: CounterAdjustment[];
}

export interface PickupReceipt {
  reservationNumber: string;
  status: string;
  pickedUpAt: string;
  memberName: string;
  memberContact: string | null;
  membershipStatus: string;
  collectedBy: string | null;
  productName: string;
  productSku: string | null;
  quantity: number;
  totalPaise: number;
  advancePaise: number;
  balancePaise: number;
  adjustmentPaise: number;
  finalPaise: number;
  branchId: string | null;
  branchChanged: boolean;
  payments: CounterPayment[];
}

export interface BalancePaymentRequest {
  amountPaise: number;
  method: CounterMethod;
  note?: string;
  idempotencyKey: string;
}

export interface HandoverRequest {
  confirm: true;
  memberConfirmed: boolean;
  collectorName?: string;
  idempotencyKey: string;
}
