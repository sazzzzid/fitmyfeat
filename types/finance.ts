import type { PaymentMethod } from "@/types/member";

export const CHARGE_STATUSES = ["paid", "failed", "refunded"] as const;
export type ChargeStatus = (typeof CHARGE_STATUSES)[number];

export interface PlatformCharge {
  id: string;
  gymId: string;
  gymName: string | null;
  subscriptionId: string;
  planName: string;
  amountPaise: number;
  commissionPercent: number;
  commissionPaise: number;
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
  amountPaise: number;
  settledAt: string;
}

export interface SettlementsResponse {
  settlements: Settlement[];
}

export interface CreateSettlementRequest {
  month: string;
}

export interface PlatformReport {
  revenuePaise: number;
  refundedPaise: number;
  commissionPaise: number;
  failedPaise: number;
  failedCount: number;
  netPaise: number;
}

export const INCOME_ACTIONS = ["assign", "renew", "switch"] as const;
export type IncomeAction = (typeof INCOME_ACTIONS)[number];

/** A membership payment. There is no separate way to add income. */
export interface GymIncome {
  id: string;
  memberId: string;
  memberName: string;
  productName: string;
  action: IncomeAction;
  listPricePaise: number;
  amountReceivedPaise: number;
  paidOn: string;
  method: PaymentMethod;
  createdAt: string;
}

export interface GymIncomeResponse {
  payments: GymIncome[];
  nextCursor?: string | null;
}

export interface Expense {
  id: string;
  category: string;
  amountPaise: number;
  paidOn: string;
  notes: string | null;
  createdAt: string;
}

export interface ExpensesResponse {
  expenses: Expense[];
  nextCursor?: string | null;
}

export interface CreateExpenseRequest {
  category: string;
  amountPaise: number;
  paidOn: string;
  notes?: string;
}

export interface OutstandingMember {
  memberId: string;
  fullName: string;
  unpaidPaise: number;
  productName: string | null;
  /** YYYY-MM-DD. Null when the member has no membership. */
  dueOn: string | null;
  membershipStatus: "active" | "expiringSoon" | "frozen" | "expired" | "none";
}

export interface OutstandingResponse {
  totalPaise: number;
  members: OutstandingMember[];
  nextCursor?: string | null;
}

export interface LedgerEntry {
  id: string;
  kind: "income" | "expense";
  paidOn: string;
  amountPaise: number;
  balancePaise: number;
  label: string;
}

export interface LedgerResponse {
  entries: LedgerEntry[];
}

export interface Invoice {
  paymentId: string;
  gymName: string;
  memberName: string;
  productName: string;
  listPricePaise: number;
  amountReceivedPaise: number;
  paidOn: string;
  method: PaymentMethod;
}

export interface Receipt {
  paymentId: string;
  gymName: string;
  memberName: string;
  amountReceivedPaise: number;
  paidOn: string;
  method: PaymentMethod;
}

export interface GymReport {
  incomePaise: number;
  expensePaise: number;
  netPaise: number;
  outstandingPaise: number;
}
