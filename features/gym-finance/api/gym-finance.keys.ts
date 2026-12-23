import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const gymFinanceKeys = {
  /** Prefix of every gym finance query. */
  gymFinance: queryKeyRoots.gymFinance,
  gymIncome: [...queryKeyRoots.gymFinance, "income"] as const,
  gymIncomeCollected: (from: string, to: string) => [...queryKeyRoots.gymFinance, "income", "collected", from, to] as const,
  gymExpenses: [...queryKeyRoots.gymFinance, "expenses"] as const,
  gymExpensesCollected: (from: string, to: string) => [...queryKeyRoots.gymFinance, "expenses", "collected", from, to] as const,
  /** Overview "Recent transactions", the first `limit=10` page for the range. */
  gymRecentTransactions: (from: string, to: string) => [...queryKeyRoots.gymFinance, "transactions", "recent", from, to] as const,
  /** Pages of the Transactions tab for one set of filters. */
  gymTransactionsList: (from: string, to: string, kind: string, method: string, q: string, sort: string) =>
    [...queryKeyRoots.gymFinance, "transactions", "list", from, to, kind, method, q.trim(), sort] as const,
  gymOutstanding: [...queryKeyRoots.gymFinance, "outstanding"] as const,
  /** Pages of outstanding members for one name search. The overview and the dues tab share the empty search. */
  gymOutstandingQuery: (query: string) => [...queryKeyRoots.gymFinance, "outstanding", query.trim()] as const,
  gymLedger: (from: string, to: string) => [...queryKeyRoots.gymFinance, "ledger", from, to] as const,
  gymReport: (from: string, to: string) => [...queryKeyRoots.gymFinance, "report", from, to] as const,
  gymInvoice: (id: string) => [...queryKeyRoots.gymFinance, "invoice", id] as const,
  gymReceipt: (id: string) => [...queryKeyRoots.gymFinance, "receipt", id] as const,
};
