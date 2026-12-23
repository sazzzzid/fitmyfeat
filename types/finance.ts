import type { PaymentMethod } from "@/types/payment";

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

export const INCOME_ACTIONS = ["assign", "renew", "switch"] as const;
export type IncomeAction = (typeof INCOME_ACTIONS)[number];

/** A membership payment recorded as gym income. Amounts are rupees. */
export interface GymIncome {
  id: string;
  memberId: string;
  memberName: string;
  productName: string;
  action: IncomeAction;
  listPrice: number;
  amountReceived: number;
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
  amount: number;
  paidOn: string;
  /** How the expense was paid. Null for an expense recorded without one. Missing in old cached data. */
  method?: PaymentMethod | null;
  notes: string | null;
  createdAt: string;
}

export interface ExpensesResponse {
  expenses: Expense[];
  nextCursor?: string | null;
}

/** One row of `GET /gym-finance/transactions`. `id` is the payment id for income. Amounts are rupees. */
export interface GymTransaction {
  id: string;
  kind: "income" | "expense";
  paidOn: string;
  createdAt: string;
  amount: number;
  /** Never null for income; null for an expense recorded without a method. */
  method: PaymentMethod | null;
  memberId: string | null;
  memberName: string | null;
  productName: string | null;
  action: IncomeAction | null;
  listPrice: number | null;
  category: string | null;
  notes: string | null;
}

export interface GymTransactionsResponse {
  transactions: GymTransaction[];
  nextCursor?: string | null;
}

export interface CreateExpenseRequest {
  category: string;
  amount: number;
  paidOn: string;
  /** Sent only when one is chosen. */
  method?: PaymentMethod;
  notes?: string;
}

export interface OutstandingMember {
  memberId: string;
  fullName: string;
  unpaidAmount: number;
  productName: string | null;
  /**
   * YYYY-MM-DD of the member's oldest part-paid payment, so a renewal does not move it. Always set for a
   * listed member; null only in data cached before this field changed meaning.
   */
  dueOn: string | null;
  /** YYYY-MM-DD the membership ends, which `dueOn` used to mean. Null without a membership. Missing in old cached data. */
  membershipEndsOn?: string | null;
  membershipStatus: "active" | "expiringSoon" | "frozen" | "expired" | "none";
}

export interface OutstandingResponse {
  total: number;
  members: OutstandingMember[];
  nextCursor?: string | null;
}

export interface LedgerEntry {
  id: string;
  kind: "income" | "expense";
  paidOn: string;
  amount: number;
  balance: number;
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
  listPrice: number;
  amountReceived: number;
  paidOn: string;
  method: PaymentMethod;
}

export interface Receipt {
  paymentId: string;
  gymName: string;
  memberName: string;
  amountReceived: number;
  paidOn: string;
  method: PaymentMethod;
}

/** Rupees for one payment method in the report range. */
export interface MethodTotals {
  income: number;
  expense: number;
  net: number;
}

export interface GymReport {
  income: number;
  expense: number;
  net: number;
  outstanding: number;
  /** `unspecified` holds expenses recorded without a method. Missing in old cached data. */
  byMethod?: {
    cash: MethodTotals;
    upi: MethodTotals;
    card: MethodTotals;
    unspecified: MethodTotals;
  };
}
