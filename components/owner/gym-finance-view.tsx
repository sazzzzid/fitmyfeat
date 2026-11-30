"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Suspense, useEffect, useRef, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  activitiesCsv,
  comparisonRange,
  FINANCE_PRESETS,
  inPaidRange,
  parseFinancePreset,
  presetRange,
  toActivities,
  type FinanceActivity,
  type FinancePreset,
} from "@/components/finance/dashboard-model";
import { FinanceDues } from "@/components/owner/finance-dues";
import { FinanceExpenses } from "@/components/owner/finance-expenses";
import { FinanceOverview } from "@/components/owner/finance-overview";
import { FinanceTransactionSheet } from "@/components/owner/finance-transaction-sheet";
import { FinanceTransactions } from "@/components/owner/finance-transactions";
import { useListCursor } from "@/components/layout/list-cursor";
import { LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { collectExpenses, collectGymIncome, getExpenses, getGymReport, getOutstanding } from "@/lib/api/finance";
import { downloadCsv } from "@/lib/csv";
import { queryKeys } from "@/lib/api/query-keys";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "transactions", label: "Transactions" },
  { id: "dues", label: "Pending dues" },
  { id: "expenses", label: "Expenses" },
] as const;

type FinanceTab = (typeof TABS)[number]["id"];

export function GymFinanceView() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <GymFinanceBody />
    </Suspense>
  );
}

function GymFinanceBody() {
  const queryClient = useQueryClient();
  const [preset, setPreset] = useState<FinancePreset>("month");
  const [tab, setTab] = useState<FinanceTab>("overview");
  const { cursor, setCursor } = useListCursor();
  const [opened, setOpened] = useState<FinanceActivity | null>(null);
  const range = presetRange(preset);
  const priorRange = comparisonRange(preset, range);
  const listKey = `${tab}|${range.from}|${range.to}`;
  const seen = useRef(listKey);
  useEffect(() => {
    if (seen.current === listKey) {
      return;
    }
    seen.current = listKey;
    setCursor(null);
  }, [listKey, setCursor]);
  // Transactions merges and sorts both lists, so it needs every row. Only the expenses table pages.
  const pagedExpenses = tab === "expenses";
  const income = useQuery({
    queryKey: queryKeys.gymIncomeCollected(range.from, range.to),
    queryFn: () => collectGymIncome(range),
    enabled: tab === "overview" || tab === "transactions",
  });
  const expenses = useQuery({
    queryKey: pagedExpenses
      ? queryKeys.gymExpensesRange(range.from, range.to, cursor)
      : queryKeys.gymExpensesCollected(range.from, range.to),
    queryFn: () => (pagedExpenses ? getExpenses(range, cursor) : collectExpenses(range)),
    enabled: tab !== "dues",
  });
  const outstanding = useQuery({ queryKey: queryKeys.gymOutstandingQuery(), queryFn: () => getOutstanding() });
  const report = useQuery({
    queryKey: queryKeys.gymReport(range.from, range.to),
    queryFn: () => getGymReport(range.from, range.to),
  });
  const prior = useQuery({
    queryKey: queryKeys.gymReport(priorRange.from, priorRange.to),
    queryFn: () => getGymReport(priorRange.from, priorRange.to),
  });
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
          <Select items={FINANCE_PRESETS} value={preset} onValueChange={(value) => setPreset(parseFinancePreset(value))}>
            <SelectTrigger aria-label="Date range" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FINANCE_PRESETS.map((item) => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            disabled={periodRows.length === 0}
            onClick={() => {
              void Promise.all([collectGymIncome(range), collectExpenses(range)]).then(([incomePage, expensePage]) => {
                const rows = inPaidRange(toActivities(incomePage.payments, expensePage.expenses), range);
                downloadCsv(`finance-${range.from}-${range.to}.csv`, activitiesCsv(rows));
              });
            }}
          >
            <Download />
            Export
          </Button>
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
          preset={preset}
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
          outstanding={outstanding.data}
          onViewAll={() => setTab("transactions")}
          onOpen={setOpened}
        />
      ) : null}
      {tab === "transactions" ? (
        <FinanceTransactions
          range={range}
          income={income.data?.payments}
          expenses={expenses.data?.expenses}
          loading={listsLoading}
          error={listsError}
          onRetry={retryLists}
          onOpen={setOpened}
        />
      ) : null}
      {tab === "dues" ? <FinanceDues /> : null}
      {tab === "expenses" ? (
        <FinanceExpenses
          range={range}
          expenses={expenses.data?.expenses}
          loading={expenses.isLoading}
          error={expenses.error}
          onRetry={() => void expenses.refetch()}
          cursor={cursor}
          nextCursor={expenses.data?.nextCursor ?? null}
          onFirst={() => setCursor(null)}
          onNext={() => setCursor(expenses.data?.nextCursor ?? null)}
        />
      ) : null}
      <FinanceTransactionSheet activity={opened} onOpenChange={(open) => { if (!open) setOpened(null); }} />
    </div>
  );
}
