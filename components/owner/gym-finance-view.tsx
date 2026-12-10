"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  activitiesCsv,
  comparisonRange,
  inPaidRange,
  toActivities,
  transactionActivity,
  type FinanceActivity,
} from "@/components/finance/dashboard-model";
import { DateRangePicker } from "@/components/finance/date-range-picker";
import { loadedMembersLabel } from "@/components/finance/ledger-view";
import { FinanceDues } from "@/components/owner/finance-dues";
import { FinanceExpenses } from "@/components/owner/finance-expenses";
import { FinanceOverview } from "@/components/owner/finance-overview";
import { FINANCE_STALE_TIME, useOutstanding } from "@/components/owner/finance-queries";
import { FinanceTransactionSheet } from "@/components/owner/finance-transaction-sheet";
import { FinanceTransactions } from "@/components/owner/finance-transactions";
import { Button } from "@/components/ui/button";
import { collectExpenses, collectGymIncome, getGymReport, getTransactions } from "@/lib/api/finance";
import { downloadCsv } from "@/lib/csv";
import { currentLocalMonthRange, type FinanceRange } from "@/lib/finance-range";
import { queryKeys } from "@/lib/api/query-keys";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "transactions", label: "Transactions" },
  { id: "dues", label: "Pending dues" },
  { id: "expenses", label: "Expenses" },
] as const;

type FinanceTab = (typeof TABS)[number]["id"];

/** Rows in the overview "Recent transactions". View all opens the Transactions tab, which pages by 100. */
const RECENT_LIMIT = 10;

/**
 * Income and expenses are loaded once per date range for the overview charts and the expenses tab, which
 * need every row. Recent transactions and the Transactions tab page through `GET /gym-finance/transactions`.
 */
export function GymFinanceView() {
  const queryClient = useQueryClient();
  const [range, setRange] = useState<FinanceRange>(currentLocalMonthRange);
  const [tab, setTab] = useState<FinanceTab>("overview");
  const [opened, setOpened] = useState<FinanceActivity | null>(null);
  const priorRange = comparisonRange(range);
  const income = useQuery({
    queryKey: queryKeys.gymIncomeCollected(range.from, range.to),
    queryFn: () => collectGymIncome(range),
    enabled: tab === "overview",
    staleTime: FINANCE_STALE_TIME,
  });
  const expenses = useQuery({
    queryKey: queryKeys.gymExpensesCollected(range.from, range.to),
    queryFn: () => collectExpenses(range),
    enabled: tab === "overview" || tab === "expenses",
    staleTime: FINANCE_STALE_TIME,
  });
  const report = useQuery({
    queryKey: queryKeys.gymReport(range.from, range.to),
    queryFn: () => getGymReport(range.from, range.to),
    enabled: tab === "overview",
    staleTime: FINANCE_STALE_TIME,
  });
  const prior = useQuery({
    queryKey: queryKeys.gymReport(priorRange.from, priorRange.to),
    queryFn: () => getGymReport(priorRange.from, priorRange.to),
    enabled: tab === "overview",
    staleTime: FINANCE_STALE_TIME,
  });
  const recent = useQuery({
    queryKey: queryKeys.gymRecentTransactions(range.from, range.to),
    queryFn: () => getTransactions(range, undefined, RECENT_LIMIT),
    enabled: tab === "overview",
    staleTime: FINANCE_STALE_TIME,
  });
  const outstanding = useOutstanding("", tab === "overview");
  const outstandingPages = outstanding.data?.pages;
  const outstandingSummary = outstandingPages
    ? {
        total: outstandingPages[0]?.total ?? 0,
        members: loadedMembersLabel(
          outstandingPages.reduce((count, page) => count + page.members.length, 0),
          outstanding.hasNextPage,
        ),
      }
    : undefined;
  const listsError = income.error ?? expenses.error;
  const listsLoading = income.isLoading || expenses.isLoading;
  const periodRows = income.data && expenses.data
    ? inPaidRange(toActivities(income.data.payments, expenses.data.expenses), range)
    : [];

  function retryLists() {
    void income.refetch();
    void expenses.refetch();
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-[1.75rem] leading-9 font-semibold tracking-tight">Finance</h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Track collections, expenses, pending payments and cashflow.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker range={range} onChange={setRange} />
          {tab === "overview" ? (
            <Button
              type="button"
              variant="outline"
              disabled={periodRows.length === 0}
              onClick={() => downloadCsv(`finance-${range.from}-${range.to}.csv`, activitiesCsv(periodRows))}
            >
              <Download />
              Export
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Refresh"
            onClick={() => void queryClient.invalidateQueries({ queryKey: queryKeys.gymFinance })}
          >
            <RefreshCw />
          </Button>
        </div>
      </header>

      <div role="tablist" aria-label="Finance" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium",
              tab === item.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <FinanceOverview
          range={range}
          report={report.data}
          prior={prior.data}
          reportLoading={report.isLoading}
          reportError={report.error}
          onRetryReport={() => void report.refetch()}
          income={income.data?.payments}
          expenses={expenses.data?.expenses}
          listsLoading={listsLoading}
          listsError={listsError}
          onRetryLists={retryLists}
          outstanding={outstandingSummary}
          outstandingFailed={outstanding.isError}
          recent={recent.data?.transactions.map(transactionActivity)}
          recentLoading={recent.isLoading}
          recentError={recent.error}
          onRetryRecent={() => void recent.refetch()}
          onViewAll={() => setTab("transactions")}
          onOpen={setOpened}
        />
      ) : null}
      {tab === "transactions" ? (
        <FinanceTransactions range={range} onOpen={setOpened} />
      ) : null}
      {tab === "dues" ? <FinanceDues /> : null}
      {tab === "expenses" ? (
        <FinanceExpenses
          range={range}
          expenses={expenses.data?.expenses}
          loading={expenses.isLoading}
          error={expenses.error}
          onRetry={() => void expenses.refetch()}
        />
      ) : null}
      <FinanceTransactionSheet activity={opened} onOpenChange={(open) => { if (!open) setOpened(null); }} />
    </div>
  );
}
