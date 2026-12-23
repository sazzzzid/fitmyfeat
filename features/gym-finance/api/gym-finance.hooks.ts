"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  financeExpensesQuery,
  financeIncomeQuery,
  financeReportQuery,
  gymIncomeQuery,
  gymReportQuery,
  invoiceQuery,
  outstandingQuery,
  receiptQuery,
  recentTransactionsQuery,
  transactionsQuery,
} from "@/features/gym-finance/api/gym-finance.queries";
import type { ActivityKind, ActivityMethod, ActivitySort } from "@/features/gym-finance/lib/dashboard-model";
import type { FinanceRange } from "@/lib/finance-range";

export function useGymIncome(enabled: boolean) {
  return useQuery({ ...gymIncomeQuery(), enabled });
}

export function useGymReport(from: string, to: string) {
  return useQuery(gymReportQuery(from, to));
}

export function useInvoice(paymentId: string) {
  return useQuery(invoiceQuery(paymentId));
}

export function useReceipt(paymentId: string) {
  return useQuery(receiptQuery(paymentId));
}

export function useTransactions(from: string, to: string, kind: ActivityKind, method: ActivityMethod, search: string, sort: ActivitySort) {
  return useInfiniteQuery(transactionsQuery(from, to, kind, method, search, sort));
}

export function useFinanceIncome(range: FinanceRange, enabled: boolean) {
  return useQuery({ ...financeIncomeQuery(range), enabled });
}

export function useFinanceExpenses(range: FinanceRange, enabled: boolean) {
  return useQuery({ ...financeExpensesQuery(range), enabled });
}

export function useFinanceReport(from: string, to: string, enabled: boolean) {
  return useQuery({ ...financeReportQuery(from, to), enabled });
}

export function useRecentTransactions(range: FinanceRange, enabled: boolean) {
  return useQuery({ ...recentTransactionsQuery(range), enabled });
}

/** Outstanding members, one page per Load more. The overview and the dues tab share the empty search. */
export function useOutstanding(query: string, enabled = true) {
  return useInfiniteQuery({ ...outstandingQuery(query), enabled });
}
