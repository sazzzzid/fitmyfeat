"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CashflowChart } from "@/components/finance/cashflow-chart";
import {
  cashflowSeries,
  chartBucket,
  CHART_RANGES,
  comparisonLabel,
  expenseTrend,
  highestCollectionDay,
  inPaidRange,
  parseChartRange,
  periodChange,
  presetRange,
  recentActivities,
  seriesHasActivity,
  toActivities,
  topPlan,
  type ChartRange,
  type FinanceActivity,
  type FinancePreset,
} from "@/components/finance/dashboard-model";
import { MethodBreakdown } from "@/components/finance/method-breakdown";
import { FinanceActivityTable } from "@/components/owner/finance-activity-table";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount, formatDay, formatPaise } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Expense, GymIncome, GymReport, OutstandingResponse } from "@/types/finance";
import type { FinanceRange } from "@/lib/finance-range";
import { getErrorMessage } from "@/lib/api/client";
import { collectExpenses, collectGymIncome } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";

export function FinanceOverview({
  preset,
  range,
  report,
  prior,
  reportLoading,
  reportError,
  onRetryReport,
  income,
  expenses,
  listsLoading,
  listsError,
  onRetryLists,
  outstanding,
  onViewAll,
  onOpen,
}: {
  preset: FinancePreset;
  range: FinanceRange;
  report: GymReport | undefined;
  prior: GymReport | undefined;
  reportLoading: boolean;
  reportError: unknown;
  onRetryReport: () => void;
  income: readonly GymIncome[] | undefined;
  expenses: readonly Expense[] | undefined;
  listsLoading: boolean;
  listsError: unknown;
  onRetryLists: () => void;
  outstanding: OutstandingResponse | undefined;
  onViewAll: () => void;
  onOpen: (row: FinanceActivity) => void;
}) {
  const comparedWith = comparisonLabel(preset);
  const activities = income && expenses ? recentActivities(inPaidRange(toActivities(income, expenses), range)) : [];

  return (
    <div className="flex flex-col gap-6">
      {reportLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {["collected", "pending", "expenses", "net"].map((key) => (
            <Skeleton key={key} className="h-[5.5rem] rounded-xl" />
          ))}
        </div>
      ) : reportError ? (
        <ErrorBlock message={getErrorMessage(reportError)} onRetry={onRetryReport} />
      ) : report ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label="Collected"
            value={formatPaise(report.incomePaise)}
            change={prior ? periodChange("income", report.incomePaise, prior.incomePaise, comparedWith) : null}
          />
          <Kpi
            label="Pending dues"
            value={formatPaise(outstanding?.totalPaise ?? report.outstandingPaise)}
            detail={
              outstanding
                ? outstanding.members.length === 1
                  ? "1 member, current"
                  : `${formatCount(outstanding.members.length)} members, current`
                : undefined
            }
          />
          <Kpi
            label="Expenses"
            value={formatPaise(report.expensePaise)}
            change={prior ? periodChange("expense", report.expensePaise, prior.expensePaise, comparedWith) : null}
          />
          <Kpi
            label="Net cashflow"
            value={formatPaise(report.netPaise)}
            emphasize={report.netPaise}
            change={prior ? periodChange("net", report.netPaise, prior.netPaise, comparedWith) : null}
          />
        </div>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(16rem,0.8fr)]">
        <RevenueCard />
        <section className="rounded-xl border border-border bg-card px-4 py-4">
          <h2 className="text-base font-semibold">Payment methods</h2>
          <div className="mt-4">
            {listsLoading ? <Skeleton className="h-28 w-full" /> : null}
            {!listsLoading && listsError ? <ErrorBlock message={getErrorMessage(listsError)} onRetry={onRetryLists} /> : null}
            {!listsLoading && !listsError && income ? <MethodBreakdown income={income} range={range} /> : null}
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Financial insights</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Insight title="Highest collection day" value={collectionInsight(income, range)} />
          <Insight title="Top revenue plan" value={planInsight(income, range)} />
          <Insight
            title="Pending members"
            value={
              outstanding
                ? `${outstanding.members.length === 1 ? "1 member" : `${formatCount(outstanding.members.length)} members`} · ${formatPaise(outstanding.totalPaise)}`
                : "Loading"
            }
          />
          <Insight
            title="Expense trend"
            value={report && prior ? expenseTrend(report.expensePaise, prior.expensePaise, comparedWith) : "Loading"}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Recent transactions</h2>
          <Button type="button" variant="link" onClick={onViewAll}>
            View all
          </Button>
        </div>
        {listsLoading ? <Skeleton className="h-40 w-full rounded-xl" /> : null}
        {listsError ? <ErrorBlock message={getErrorMessage(listsError)} onRetry={onRetryLists} /> : null}
        {income && expenses && activities.length === 0 ? (
          <EmptyBlock title="No transactions in this period." description="Collections and expenses for the selected dates show up here." />
        ) : null}
        {activities.length > 0 ? <FinanceActivityTable rows={activities} onOpen={onOpen} /> : null}
      </section>
    </div>
  );
}

function RevenueCard() {
  const [chartRange, setChartRange] = useState<ChartRange>("30d");
  const range = presetRange(chartRange);
  const income = useQuery({
    queryKey: queryKeys.gymIncomeCollected(range.from, range.to),
    queryFn: () => collectGymIncome(range),
  });
  const expenses = useQuery({
    queryKey: queryKeys.gymExpensesCollected(range.from, range.to),
    queryFn: () => collectExpenses(range),
  });
  const loading = income.isLoading || expenses.isLoading;
  const error = income.error ?? expenses.error;
  const payments = income.data?.payments;
  const expenseRows = expenses.data?.expenses;
  const points = payments && expenseRows ? cashflowSeries(payments, expenseRows, range, chartBucket(chartRange)) : [];

  return (
    <section className="rounded-xl border border-border bg-card px-4 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold">Revenue vs expenses</h2>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Chart range">
          {CHART_RANGES.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={chartRange === item.value ? "secondary" : "ghost"}
              aria-pressed={chartRange === item.value}
              onClick={() => setChartRange(parseChartRange(item.value))}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-primary" /> Revenue</span>
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-foreground/30" /> Expenses</span>
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-foreground" /> Net cashflow</span>
      </div>
      <div className="mt-2">
        {loading ? <Skeleton className="h-56 w-full" /> : null}
        {error ? <ErrorBlock message={getErrorMessage(error)} onRetry={() => { void income.refetch(); void expenses.refetch(); }} /> : null}
        {payments && expenseRows && !seriesHasActivity(points) ? (
          <p className="py-10 text-sm text-muted-foreground">No collections or expenses in this range.</p>
        ) : null}
        {points.length > 0 && seriesHasActivity(points) ? <CashflowChart points={points} /> : null}
      </div>
    </section>
  );
}

function Kpi({
  label,
  value,
  detail,
  change,
  emphasize,
}: {
  label: string;
  value: string;
  detail?: string;
  change?: { text: string; favorable: boolean } | null;
  emphasize?: number;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-xl font-semibold tracking-tight tabular-nums", emphasize !== undefined && emphasize < 0 && "text-destructive", emphasize !== undefined && emphasize > 0 && "text-primary-strong")}>
        {value}
      </p>
      {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
      {change ? (
        <p className={cn("mt-1 text-xs", change.favorable ? "text-primary-strong" : "text-muted-foreground")}>{change.text}</p>
      ) : change === null ? (
        <p className="mt-1 text-xs text-muted-foreground">No previous period to compare</p>
      ) : null}
    </div>
  );
}

function Insight({ title, value }: { title: string; value: string }) {
  return (
    <li className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </li>
  );
}

function collectionInsight(income: readonly GymIncome[] | undefined, range: FinanceRange): string {
  if (!income) {
    return "Loading";
  }
  const day = highestCollectionDay(income, range);
  return day ? `${formatDay(day.paidOn)} · ${formatPaise(day.amountPaise)}` : "None in this period";
}

function planInsight(income: readonly GymIncome[] | undefined, range: FinanceRange): string {
  if (!income) {
    return "Loading";
  }
  const plan = topPlan(income, range);
  return plan ? `${plan.name} · ${formatPaise(plan.amountPaise)}` : "None in this period";
}
