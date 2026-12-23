import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import {
  collectExpenses,
  collectGymIncome,
  getGymReport,
  getInvoice,
  getOutstanding,
  getReceipt,
  getTransactions,
} from "@/features/gym-finance/api/gym-finance.fetchers";
import { gymFinanceKeys } from "@/features/gym-finance/api/gym-finance.keys";
import type { ActivityKind, ActivityMethod, ActivitySort } from "@/features/gym-finance/lib/dashboard-model";
import { FINANCE_STALE_TIME, RECENT_LIMIT } from "@/features/gym-finance/constants";
import type { FinanceRange } from "@/lib/finance-range";

export function gymIncomeQuery() {
  return queryOptions({
    queryKey: gymFinanceKeys.gymIncome,
    queryFn: () => collectGymIncome(),
  });
}

export function gymReportQuery(from: string, to: string) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymReport(from, to),
    queryFn: () => getGymReport(from, to),
  });
}

export function invoiceQuery(paymentId: string) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymInvoice(paymentId),
    queryFn: () => getInvoice(paymentId),
  });
}

export function receiptQuery(paymentId: string) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymReceipt(paymentId),
    queryFn: () => getReceipt(paymentId),
  });
}

export function transactionsQuery(from: string, to: string, kind: ActivityKind, method: ActivityMethod, search: string, sort: ActivitySort) {
  return infiniteQueryOptions({
    queryKey: gymFinanceKeys.gymTransactionsList(from, to, kind, method, search, sort),
    queryFn: ({ pageParam }) =>
      getTransactions(
        {
          from,
          to,
          kind: kind === "all" ? undefined : kind,
          method: method === "all" ? undefined : method,
          q: search,
          sort,
        },
        pageParam,
      ),
    initialPageParam: "",
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: FINANCE_STALE_TIME,
  });
}

export function financeIncomeQuery(range: FinanceRange) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymIncomeCollected(range.from, range.to),
    queryFn: () => collectGymIncome(range),
    staleTime: FINANCE_STALE_TIME,
  });
}

export function financeExpensesQuery(range: FinanceRange) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymExpensesCollected(range.from, range.to),
    queryFn: () => collectExpenses(range),
    staleTime: FINANCE_STALE_TIME,
  });
}

export function financeReportQuery(from: string, to: string) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymReport(from, to),
    queryFn: () => getGymReport(from, to),
    staleTime: FINANCE_STALE_TIME,
  });
}

export function recentTransactionsQuery(range: FinanceRange) {
  return queryOptions({
    queryKey: gymFinanceKeys.gymRecentTransactions(range.from, range.to),
    queryFn: () => getTransactions(range, undefined, RECENT_LIMIT),
    staleTime: FINANCE_STALE_TIME,
  });
}

/** Outstanding members, one page per Load more. The overview and the dues tab share the empty search. */
export function outstandingQuery(query: string) {
  return infiniteQueryOptions({
    queryKey: gymFinanceKeys.gymOutstandingQuery(query),
    queryFn: ({ pageParam }) => getOutstanding(query, pageParam),
    initialPageParam: "",
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: FINANCE_STALE_TIME,
  });
}
