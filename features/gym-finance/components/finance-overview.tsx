"use client";

import { CashflowChart } from "@/features/gym-finance/components/cashflow-chart";
import {
  cashflowSeries,
  chartBucket,
  comparisonLabel,
  expenseTrend,
  highestCollectionDay,
  periodChange,
  seriesHasActivity,
  topPlan,
  type FinanceActivity,
} from "@/features/gym-finance/lib/dashboard-model";
import { MethodBreakdown, MethodTotalsTable } from "@/features/gym-finance/components/method-breakdown";
import { FinanceActivityTable } from "@/features/gym-finance/components/finance-activity-table";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDay, formatRupees } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Expense, GymIncome, GymReport } from "@/features/gym-finance/types/finance";
import type { FinanceRange } from "@/lib/finance-range";
import { getErrorMessage } from "@/lib/api/client";

export function FinanceOverview({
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
  outstandingFailed,
  recent,
  recentLoading,
  recentError,
  onRetryRecent,
  onViewAll,
  onOpen,
}: {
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
  /** `members` is a label such as "3 members" or "100+ members". */
  outstanding: { total: number; members: string } | undefined;
  outstandingFailed: boolean;
  /** The newest rows from `GET /gym-finance/transactions`. */
  recent: readonly FinanceActivity[] | undefined;
  recentLoading: boolean;
  recentError: unknown;
  onRetryRecent: () => void;
  onViewAll: () => void;
  onOpen: (row: FinanceActivity) => void;
}) {
  const comparedWith = comparisonLabel(range);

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
            value={formatRupees(report.income)}
            change={prior ? periodChange("income", report.income, prior.income, comparedWith) : null}
          />
          <Kpi
            label="Pending dues"
            value={formatRupees(outstanding?.total ?? report.outstanding)}
            detail={outstanding ? `${outstanding.members}, current` : undefined}
          />
          <Kpi
            label="Expenses"
            value={formatRupees(report.expense)}
            change={prior ? periodChange("expense", report.expense, prior.expense, comparedWith) : null}
          />
          <Kpi
            label="Net cashflow"
            value={formatRupees(report.net)}
            emphasize={report.net}
            change={prior ? periodChange("net", report.net, prior.net, comparedWith) : null}
          />
        </div>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(16rem,0.8fr)]">
        <RevenueCard
          range={range}
          income={income}
          expenses={expenses}
          loading={listsLoading}
          error={listsError}
          onRetry={onRetryLists}
        />
        <section className="rounded-xl border border-border bg-card px-4 py-4">
          <h2 className="text-base font-semibold">Payment methods</h2>
          <div className="mt-4">
            {report?.byMethod ? (
              <MethodTotalsTable byMethod={report.byMethod} />
            ) : (
              <>
                {listsLoading ? <Skeleton className="h-28 w-full" /> : null}
                {!listsLoading && listsError ? <ErrorBlock message={getErrorMessage(listsError)} onRetry={onRetryLists} /> : null}
                {!listsLoading && !listsError && income ? <MethodBreakdown income={income} range={range} /> : null}
              </>
            )}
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
                ? `${outstanding.members} · ${formatRupees(outstanding.total)}`
                : outstandingFailed
                  ? "Unavailable"
                  : "Loading"
            }
          />
          <Insight
            title="Expense trend"
            value={report && prior ? expenseTrend(report.expense, prior.expense, comparedWith) : "Loading"}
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
        {recentLoading ? <Skeleton className="h-40 w-full rounded-xl" /> : null}
        {recentError ? <ErrorBlock message={getErrorMessage(recentError)} onRetry={onRetryRecent} /> : null}
        {recent && recent.length === 0 ? (
          <EmptyBlock title="No transactions in this period." description="Collections and expenses for the selected dates show up here." />
        ) : null}
        {recent && recent.length > 0 ? <FinanceActivityTable rows={recent} onOpen={onOpen} /> : null}
      </section>
    </div>
  );
}

function RevenueCard({
  range,
  income,
  expenses,
  loading,
  error,
  onRetry,
}: {
  range: FinanceRange;
  income: readonly GymIncome[] | undefined;
  expenses: readonly Expense[] | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const points = income && expenses ? cashflowSeries(income, expenses, range, chartBucket(range)) : [];

  return (
    <section className="rounded-xl border border-border bg-card px-4 py-4">
      <h2 className="text-base font-semibold">Revenue vs expenses</h2>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-primary" /> Revenue</span>
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-foreground/30" /> Expenses</span>
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-foreground" /> Net cashflow</span>
      </div>
      <div className="mt-2">
        {loading ? <Skeleton className="h-56 w-full" /> : null}
        {error ? <ErrorBlock message={getErrorMessage(error)} onRetry={onRetry} /> : null}
        {income && expenses && !seriesHasActivity(points) ? (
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
  return day ? `${formatDay(day.paidOn)} · ${formatRupees(day.amount)}` : "None in this period";
}

function planInsight(income: readonly GymIncome[] | undefined, range: FinanceRange): string {
  if (!income) {
    return "Loading";
  }
  const plan = topPlan(income, range);
  return plan ? `${plan.name} · ${formatRupees(plan.amount)}` : "None in this period";
}
