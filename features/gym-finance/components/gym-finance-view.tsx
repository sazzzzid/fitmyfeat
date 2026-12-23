"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  activitiesCsv,
  comparisonRange,
  inPaidRange,
  toActivities,
  transactionActivity,
  type FinanceActivity,
} from "@/features/gym-finance/lib/dashboard-model";
import { DateRangePicker } from "@/components/charts/date-range-picker";
import { loadedMembersLabel } from "@/features/gym-finance/components/ledger-view";
import { FinanceDues } from "@/features/gym-finance/components/finance-dues";
import { FinanceExpenses } from "@/features/gym-finance/components/finance-expenses";
import { FinanceOverview } from "@/features/gym-finance/components/finance-overview";
import {
  useOutstanding,
  useFinanceExpenses,
  useFinanceIncome,
  useFinanceReport,
  useRecentTransactions,
} from "@/features/gym-finance/api/gym-finance.hooks";
import { FinanceTransactionSheet } from "@/features/gym-finance/components/finance-transaction-sheet";
import { FinanceTransactions } from "@/features/gym-finance/components/finance-transactions";
import { Button } from "@/components/ui/button";
import { downloadCsv } from "@/lib/csv";
import { currentLocalMonthRange, type FinanceRange } from "@/lib/finance-range";
import { gymFinanceKeys } from "@/features/gym-finance/api/gym-finance.keys";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "transactions", label: "Transactions" },
  { id: "dues", label: "Pending dues" },
  { id: "expenses", label: "Expenses" },
] as const;

type FinanceTab = (typeof TABS)[number]["id"];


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
  const income = useFinanceIncome(range, tab === "overview");
  const expenses = useFinanceExpenses(range, tab === "overview" || tab === "expenses");
  const report = useFinanceReport(range.from, range.to, tab === "overview");
  const prior = useFinanceReport(priorRange.from, priorRange.to, tab === "overview");
  const recent = useRecentTransactions(range, tab === "overview");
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
            onClick={() => void queryClient.invalidateQueries({ queryKey: gymFinanceKeys.gymFinance })}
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
