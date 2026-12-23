import { apiClient } from "@/lib/api/client";
import { collectPages, LIST_LIMIT, pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type {
  ChargeStatus,
  CreateExpenseRequest,
  CreateSettlementRequest,
  Expense,
  ExpensesResponse,
  GymIncome,
  GymIncomeResponse,
  GymReport,
  GymTransaction,
  GymTransactionsResponse,
  Invoice,
  LedgerResponse,
  OutstandingResponse,
  PlatformCharge,
  PlatformPaymentsResponse,
  PlatformReport,
  Receipt,
  Settlement,
  SettlementsResponse,
} from "@/types/finance";
import type { PaymentMethod } from "@/types/member";

export interface PlatformPaymentQuery {
  status?: ChargeStatus;
  from?: string;
  to?: string;
  gymId?: string;
}

export async function getPlatformPayments(
  query: PlatformPaymentQuery = {},
  cursor?: string,
): Promise<PlatformPaymentsResponse> {
  const response = await apiClient.get<unknown>("/platform-finance/payments", {
    params: pageParams(
      { status: query.status, from: query.from, to: query.to, gymId: query.gymId },
      pageCursor(cursor),
    ),
  });
  const page = parsePage<PlatformCharge>(response.data, "payments");
  return { payments: page.items, nextCursor: page.nextCursor };
}

/** Every charge in the filter. The gym picker uses this. The payments table uses `getPlatformPayments`. */
export async function collectPlatformPayments(query: PlatformPaymentQuery = {}): Promise<PlatformPaymentsResponse> {
  const payments = await collectPages(async (cursor) => {
    const page = await getPlatformPayments(query, cursor);
    return { items: page.payments, nextCursor: page.nextCursor };
  });
  return { payments };
}

/** Refunds the full charge. There is no amount body, and the subscription end date is unchanged. */
export async function refundPlatformCharge(id: string): Promise<PlatformCharge> {
  const response = await apiClient.post<PlatformCharge>(
    `/platform-finance/payments/${encodeURIComponent(id)}/refund`,
  );
  return response.data;
}

/** Records a failed charge for a `pending_payment` subscription. There is no body. */
export async function markSubscriptionFailed(id: string): Promise<PlatformCharge> {
  const response = await apiClient.post<PlatformCharge>(
    `/platform-finance/subscriptions/${encodeURIComponent(id)}/fail`,
  );
  return response.data;
}

export async function getSettlements(): Promise<SettlementsResponse> {
  const response = await apiClient.get<SettlementsResponse>("/platform-finance/settlements");
  return response.data;
}

/** The server calculates the amount. One settlement per month. */
export async function createSettlement(month: string): Promise<Settlement> {
  const body: CreateSettlementRequest = { month };
  const response = await apiClient.post<Settlement>("/platform-finance/settlements", body);
  return response.data;
}

export async function getPlatformReport(from: string, to: string): Promise<PlatformReport> {
  const response = await apiClient.get<PlatformReport>("/platform-finance/report", {
    params: { from, to },
  });
  return response.data;
}

/** `from` and `to` are inclusive `YYYY-MM-DD` on `paidOn`. Omit both for the full list. One page. */
export async function getGymIncome(range?: { from: string; to: string }, cursor?: string): Promise<GymIncomeResponse> {
  const response = await apiClient.get<unknown>("/gym-finance/income", {
    params: pageParams({ from: range?.from, to: range?.to }, pageCursor(cursor)),
  });
  const page = parsePage<GymIncome>(response.data, "payments");
  return { payments: page.items, nextCursor: page.nextCursor };
}

/** Every income row. Dashboard counts and finance charts use this. Tables use `getGymIncome`. */
export async function collectGymIncome(range?: { from: string; to: string }): Promise<GymIncomeResponse> {
  const payments = await collectPages(async (cursor) => {
    const page = await getGymIncome(range, cursor);
    return { items: page.payments, nextCursor: page.nextCursor };
  });
  return { payments };
}

/** `from` and `to` are inclusive `YYYY-MM-DD` on `paidOn`. Omit both for the full list. One page. */
export async function getExpenses(range?: { from: string; to: string }, cursor?: string): Promise<ExpensesResponse> {
  const response = await apiClient.get<unknown>("/gym-finance/expenses", {
    params: pageParams({ from: range?.from, to: range?.to }, pageCursor(cursor)),
  });
  const page = parsePage<Expense>(response.data, "expenses");
  return { expenses: page.items, nextCursor: page.nextCursor };
}

/** Every expense row. Finance charts use this. The expenses table uses `getExpenses`. */
export async function collectExpenses(range?: { from: string; to: string }): Promise<ExpensesResponse> {
  const expenses = await collectPages(async (cursor) => {
    const page = await getExpenses(range, cursor);
    return { items: page.expenses, nextCursor: page.nextCursor };
  });
  return { expenses };
}

export interface TransactionQuery {
  from: string;
  to: string;
  kind?: "income" | "expense";
  /** The server leaves expenses out when a method is set, because they have no method. */
  method?: PaymentMethod;
  q?: string;
  sort?: "newest" | "oldest" | "amount";
}

/**
 * Income and expenses merged, filtered, and sorted by the server. One page of at most `limit` rows.
 * A cursor only works with the filters it was issued for, so a filter change starts from the first page.
 */
export async function getTransactions(
  query: TransactionQuery,
  cursor?: string,
  limit = LIST_LIMIT,
): Promise<GymTransactionsResponse> {
  const response = await apiClient.get<unknown>("/gym-finance/transactions", {
    params: {
      ...pageParams(
        { from: query.from, to: query.to, kind: query.kind, method: query.method, q: query.q?.trim(), sort: query.sort },
        pageCursor(cursor),
      ),
      limit,
    },
  });
  const page = parsePage<GymTransaction>(response.data, "transactions");
  return { transactions: page.items, nextCursor: page.nextCursor };
}

export async function createExpense(body: CreateExpenseRequest): Promise<Expense> {
  const response = await apiClient.post<Expense>("/gym-finance/expenses", body);
  return response.data;
}

/**
 * `q` matches the member name and is omitted when blank. `total` is the filtered total in rupees. One page,
 * largest unpaid amount first. The API has no `sort` param, so none is sent.
 */
export async function getOutstanding(query?: string, cursor?: string, signal?: AbortSignal): Promise<OutstandingResponse> {
  const q = query?.trim();
  const response = await apiClient.get<unknown>("/gym-finance/outstanding", {
    params: pageParams({ q }, pageCursor(cursor)),
    signal,
  });
  const page = parsePage<OutstandingResponse["members"][number]>(response.data, "members");
  const total = typeof page.total === "number" ? page.total : 0;
  return { total, members: page.items, nextCursor: page.nextCursor };
}

/**
 * Every outstanding member for one search, following `nextCursor` to the last page. Aborting the signal
 * stops the walk. `total` comes from the first page.
 */
export async function collectOutstanding(query: string, signal?: AbortSignal): Promise<OutstandingResponse> {
  let total = 0;
  let first = true;
  const members = await collectPages(async (cursor) => {
    signal?.throwIfAborted();
    const page = await getOutstanding(query, cursor, signal);
    if (first) {
      total = page.total;
      first = false;
    }
    return { items: page.members, nextCursor: page.nextCursor };
  });
  return { total, members, nextCursor: null };
}

export async function getLedger(from: string, to: string): Promise<LedgerResponse> {
  const response = await apiClient.get<LedgerResponse>("/gym-finance/ledger", {
    params: { from, to },
  });
  return response.data;
}

export async function getInvoice(id: string): Promise<Invoice> {
  const response = await apiClient.get<Invoice>(`/gym-finance/payments/${encodeURIComponent(id)}/invoice`);
  return response.data;
}

export async function getReceipt(id: string): Promise<Receipt> {
  const response = await apiClient.get<Receipt>(`/gym-finance/payments/${encodeURIComponent(id)}/receipt`);
  return response.data;
}

export async function getGymReport(from: string, to: string): Promise<GymReport> {
  const response = await apiClient.get<GymReport>("/gym-finance/report", {
    params: { from, to },
  });
  return response.data;
}
