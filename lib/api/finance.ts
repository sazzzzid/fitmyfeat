import { apiClient } from "@/lib/api/client";
import { collectPages, pageParams } from "@/lib/api/pages";
import type {
  ChargeStatus,
  CreateExpenseRequest,
  CreateSettlementRequest,
  Expense,
  ExpensesResponse,
  GymIncomeResponse,
  GymReport,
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

export interface PlatformPaymentQuery {
  status?: ChargeStatus;
  from?: string;
  to?: string;
  gymId?: string;
}

export async function getPlatformPayments(query: PlatformPaymentQuery = {}): Promise<PlatformPaymentsResponse> {
  const payments = await collectPages(async (cursor) => {
    const response = await apiClient.get<PlatformPaymentsResponse>("/platform-finance/payments", {
      params: pageParams({ status: query.status, from: query.from, to: query.to, gymId: query.gymId }, cursor),
    });
    return { items: response.data.payments, nextCursor: response.data.nextCursor };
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

/** `from` and `to` are inclusive `YYYY-MM-DD` on `paidOn`. Omit both for the full list. */
export async function getGymIncome(range?: { from: string; to: string }): Promise<GymIncomeResponse> {
  const payments = await collectPages(async (cursor) => {
    const response = await apiClient.get<GymIncomeResponse>("/gym-finance/income", {
      params: pageParams({ from: range?.from, to: range?.to }, cursor),
    });
    return { items: response.data.payments, nextCursor: response.data.nextCursor };
  });
  return { payments };
}

/** `from` and `to` are inclusive `YYYY-MM-DD` on `paidOn`. Omit both for the full list. */
export async function getExpenses(range?: { from: string; to: string }): Promise<ExpensesResponse> {
  const expenses = await collectPages(async (cursor) => {
    const response = await apiClient.get<ExpensesResponse>("/gym-finance/expenses", {
      params: pageParams({ from: range?.from, to: range?.to }, cursor),
    });
    return { items: response.data.expenses, nextCursor: response.data.nextCursor };
  });
  return { expenses };
}

export async function createExpense(body: CreateExpenseRequest): Promise<Expense> {
  const response = await apiClient.post<Expense>("/gym-finance/expenses", body);
  return response.data;
}

/** `q` matches the member name and is omitted when blank. `totalPaise` is the filtered total, taken from the first page. */
export async function getOutstanding(query?: string): Promise<OutstandingResponse> {
  const q = query?.trim();
  let totalPaise = 0;
  const members = await collectPages(async (cursor) => {
    const response = await apiClient.get<OutstandingResponse>("/gym-finance/outstanding", {
      params: pageParams({ q }, cursor),
    });
    if (!cursor) {
      totalPaise = response.data.totalPaise;
    }
    return { items: response.data.members, nextCursor: response.data.nextCursor };
  });
  return { totalPaise, members };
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
