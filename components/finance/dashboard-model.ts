import { csvCell } from "@/lib/csv";
import { currentLocalMonthRange, type FinanceRange } from "@/lib/finance-range";
import { formatMonth } from "@/lib/format";
import type { Expense, GymIncome } from "@/types/finance";
import type { PaymentMethod } from "@/types/member";

export const FINANCE_PRESETS = [
  { value: "month", label: "This month" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "3m", label: "Last 3 months" },
  { value: "6m", label: "Last 6 months" },
  { value: "1y", label: "Last 12 months" },
] as const;

export type FinancePreset = (typeof FINANCE_PRESETS)[number]["value"];

export const CHART_RANGES = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "3m", label: "3M" },
  { value: "6m", label: "6M" },
  { value: "1y", label: "1Y" },
] as const;

export type ChartRange = (typeof CHART_RANGES)[number]["value"];

export const ACTIVITY_KINDS = [
  { value: "all", label: "All types" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
] as const;

export type ActivityKind = (typeof ACTIVITY_KINDS)[number]["value"];

export const ACTIVITY_METHODS = [
  { value: "all", label: "All methods" },
  { value: "upi", label: "UPI" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
] as const;

export type ActivityMethod = (typeof ACTIVITY_METHODS)[number]["value"];

export const ACTIVITY_SORTS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "amount", label: "Amount" },
] as const;

export type ActivitySort = (typeof ACTIVITY_SORTS)[number]["value"];

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Staff Salary",
  "Equipment",
  "Maintenance",
  "Cleaning",
  "Marketing",
  "Software",
  "Other",
] as const;

const DAY_LABEL = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function parseUtc(day: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const year = Number(match?.[1] ?? 0);
  const month = Number(match?.[2] ?? 1);
  const date = Number(match?.[3] ?? 1);
  return new Date(Date.UTC(year, month - 1, date));
}

function formatUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function localDay(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const date = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${date}`;
}

/** Shifts a calendar date by whole months and clamps the day to the target month. */
export function shiftMonths(day: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const year = Number(match?.[1] ?? 0);
  const month = Number(match?.[2] ?? 1);
  const date = Number(match?.[3] ?? 1);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return formatUtc(new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(date, last))));
}

function addDays(day: string, days: number): string {
  return formatUtc(new Date(parseUtc(day).getTime() + days * 86_400_000));
}

export function presetRange(preset: FinancePreset | ChartRange, now = new Date()): FinanceRange {
  if (preset === "month") {
    return currentLocalMonthRange(now);
  }
  const today = localDay(now);
  if (preset === "7d") {
    return { from: addDays(today, -6), to: today };
  }
  if (preset === "30d") {
    return { from: addDays(today, -29), to: today };
  }
  const months = preset === "3m" ? -3 : preset === "6m" ? -6 : -12;
  return { from: shiftMonths(today, months), to: today };
}

/** The period used for "vs last month" or "vs previous period". */
export function comparisonRange(preset: FinancePreset, range: FinanceRange): FinanceRange {
  if (preset === "month") {
    return { from: shiftMonths(range.from, -1), to: shiftMonths(range.to, -1) };
  }
  const start = parseUtc(range.from).getTime();
  const end = parseUtc(range.to).getTime();
  const days = Math.round((end - start) / 86_400_000) + 1;
  const previousEnd = addDays(range.from, -1);
  return { from: addDays(previousEnd, -(days - 1)), to: previousEnd };
}

export function comparisonLabel(preset: FinancePreset): string {
  return preset === "month" ? "vs last month" : "vs previous period";
}

export function parseFinancePreset(value: unknown): FinancePreset {
  const match = FINANCE_PRESETS.find((item) => item.value === value);
  return match ? match.value : "month";
}

export function parseChartRange(value: unknown): ChartRange {
  const match = CHART_RANGES.find((item) => item.value === value);
  return match ? match.value : "30d";
}

export function parseActivityKind(value: unknown): ActivityKind {
  const match = ACTIVITY_KINDS.find((item) => item.value === value);
  return match ? match.value : "all";
}

export function parseActivityMethod(value: unknown): ActivityMethod {
  const match = ACTIVITY_METHODS.find((item) => item.value === value);
  return match ? match.value : "all";
}

export function parseActivitySort(value: unknown): ActivitySort {
  const match = ACTIVITY_SORTS.find((item) => item.value === value);
  return match ? match.value : "newest";
}

export interface PeriodChange {
  text: string;
  favorable: boolean;
}

export function periodChange(
  metric: "income" | "expense" | "net",
  current: number,
  previous: number,
  comparedWith: string,
): PeriodChange | null {
  if (previous === 0) {
    return null;
  }
  const rounded = Math.round((((current - previous) / Math.abs(previous)) * 100) * 10) / 10;
  const arrow = rounded > 0 ? "↑" : rounded < 0 ? "↓" : "→";
  return {
    text: `${arrow} ${Math.abs(rounded).toFixed(1)}% ${comparedWith}`,
    favorable: metric === "expense" ? rounded < 0 : rounded > 0,
  };
}

export function expenseTrend(current: number, previous: number, comparedWith: string): string {
  if (previous === 0) {
    return current === 0 ? "No expenses in either period" : "No expenses in the previous period";
  }
  const rounded = Math.round(((current - previous) / Math.abs(previous)) * 100);
  if (rounded === 0) {
    return `Same ${comparedWith}`;
  }
  return `${Math.abs(rounded)}% ${rounded > 0 ? "higher" : "lower"} ${comparedWith}`;
}

export function inPaidRange<T extends { paidOn: string }>(rows: readonly T[], range: FinanceRange): T[] {
  return rows.filter((row) => row.paidOn >= range.from && row.paidOn <= range.to);
}

export interface FinanceActivity {
  id: string;
  paymentId: string | null;
  kind: "income" | "expense";
  paidOn: string;
  createdAt: string;
  title: string;
  detail: string;
  method: PaymentMethod | null;
  amountPaise: number;
  memberId: string | null;
  listPricePaise: number | null;
  notes: string | null;
  category: string | null;
}

export function toActivities(income: readonly GymIncome[], expenses: readonly Expense[]): FinanceActivity[] {
  return [
    ...income.map((payment) => ({
      id: `income:${payment.id}`,
      paymentId: payment.id,
      kind: "income" as const,
      paidOn: payment.paidOn,
      createdAt: payment.createdAt,
      title: payment.memberName,
      detail: payment.productName,
      method: payment.method,
      amountPaise: payment.amountReceivedPaise,
      memberId: payment.memberId,
      listPricePaise: payment.listPricePaise,
      notes: null,
      category: null,
    })),
    ...expenses.map((expense) => ({
      id: `expense:${expense.id}`,
      paymentId: null,
      kind: "expense" as const,
      paidOn: expense.paidOn,
      createdAt: expense.createdAt,
      title: expense.category,
      detail: expense.notes && expense.notes.length > 0 ? expense.notes : "—",
      method: null,
      amountPaise: expense.amountPaise,
      memberId: null,
      listPricePaise: null,
      notes: expense.notes,
      category: expense.category,
    })),
  ];
}

function byRecent(left: FinanceActivity, right: FinanceActivity): number {
  return right.paidOn.localeCompare(left.paidOn) || right.createdAt.localeCompare(left.createdAt);
}

export function recentActivities(rows: readonly FinanceActivity[], limit = 8): FinanceActivity[] {
  return [...rows].sort(byRecent).slice(0, limit);
}

export function filterActivities(
  rows: readonly FinanceActivity[],
  options: { query: string; kind: ActivityKind; method: ActivityMethod; sort: ActivitySort },
): FinanceActivity[] {
  const query = options.query.trim().toLowerCase();
  const matched = rows.filter((row) => {
    if (options.kind !== "all" && row.kind !== options.kind) {
      return false;
    }
    if (options.method !== "all" && row.method !== options.method) {
      return false;
    }
    if (query.length === 0) {
      return true;
    }
    return `${row.title} ${row.detail}`.toLowerCase().includes(query);
  });
  return matched.sort((left, right) => {
    if (options.sort === "amount") {
      return right.amountPaise - left.amountPaise || byRecent(left, right);
    }
    if (options.sort === "oldest") {
      return left.paidOn.localeCompare(right.paidOn) || left.createdAt.localeCompare(right.createdAt);
    }
    return byRecent(left, right);
  });
}

export interface CashflowPoint {
  key: string;
  label: string;
  incomePaise: number;
  expensePaise: number;
  netPaise: number;
}

function eachDay(range: FinanceRange): string[] {
  const days: string[] = [];
  for (let cursor = range.from; cursor <= range.to; cursor = addDays(cursor, 1)) {
    days.push(cursor);
  }
  return days;
}

function eachMonth(range: FinanceRange): string[] {
  const months: string[] = [];
  let cursor = range.from.slice(0, 7);
  const end = range.to.slice(0, 7);
  while (cursor <= end) {
    months.push(cursor);
    cursor = shiftMonths(`${cursor}-01`, 1).slice(0, 7);
  }
  return months;
}

/** Continuous buckets so the axis stays readable when some days have no rows. */
export function cashflowSeries(
  income: readonly Pick<GymIncome, "paidOn" | "amountReceivedPaise">[],
  expenses: readonly Pick<Expense, "paidOn" | "amountPaise">[],
  range: FinanceRange,
  bucket: "day" | "month",
): CashflowPoint[] {
  const keys = bucket === "day" ? eachDay(range) : eachMonth(range);
  const points = new Map<string, CashflowPoint>(
    keys.map((key) => [
      key,
      {
        key,
        label: bucket === "day" ? DAY_LABEL.format(parseUtc(key)) : formatMonth(key),
        incomePaise: 0,
        expensePaise: 0,
        netPaise: 0,
      },
    ]),
  );
  for (const payment of income) {
    const key = bucket === "day" ? payment.paidOn : payment.paidOn.slice(0, 7);
    const point = points.get(key);
    if (point) {
      point.incomePaise += payment.amountReceivedPaise;
    }
  }
  for (const expense of expenses) {
    const key = bucket === "day" ? expense.paidOn : expense.paidOn.slice(0, 7);
    const point = points.get(key);
    if (point) {
      point.expensePaise += expense.amountPaise;
    }
  }
  for (const point of points.values()) {
    point.netPaise = point.incomePaise - point.expensePaise;
  }
  return [...points.values()];
}

export function chartBucket(range: ChartRange): "day" | "month" {
  return range === "7d" || range === "30d" ? "day" : "month";
}

export function seriesHasActivity(points: readonly CashflowPoint[]): boolean {
  return points.some((point) => point.incomePaise !== 0 || point.expensePaise !== 0);
}

export interface MethodShare {
  method: PaymentMethod;
  amountPaise: number;
  percent: number;
}

const METHOD_ORDER: readonly PaymentMethod[] = ["upi", "cash", "card"];

export function methodShares(
  income: readonly Pick<GymIncome, "paidOn" | "method" | "amountReceivedPaise">[],
  range: FinanceRange,
): { totalPaise: number; shares: MethodShare[] } {
  const totals = new Map<PaymentMethod, number>(METHOD_ORDER.map((method) => [method, 0]));
  for (const payment of inPaidRange(income, range)) {
    totals.set(payment.method, (totals.get(payment.method) ?? 0) + payment.amountReceivedPaise);
  }
  const totalPaise = [...totals.values()].reduce((sum, amount) => sum + amount, 0);
  return {
    totalPaise,
    shares: METHOD_ORDER.map((method) => ({
      method,
      amountPaise: totals.get(method) ?? 0,
      percent: totalPaise === 0 ? 0 : Math.round(((totals.get(method) ?? 0) / totalPaise) * 100),
    })),
  };
}

export function highestCollectionDay(
  income: readonly Pick<GymIncome, "paidOn" | "amountReceivedPaise">[],
  range: FinanceRange,
): { paidOn: string; amountPaise: number } | null {
  const totals = new Map<string, number>();
  for (const payment of inPaidRange(income, range)) {
    totals.set(payment.paidOn, (totals.get(payment.paidOn) ?? 0) + payment.amountReceivedPaise);
  }
  let best: { paidOn: string; amountPaise: number } | null = null;
  for (const [paidOn, amountPaise] of totals) {
    if (!best || amountPaise > best.amountPaise || (amountPaise === best.amountPaise && paidOn > best.paidOn)) {
      best = { paidOn, amountPaise };
    }
  }
  return best;
}

export function topPlan(
  income: readonly Pick<GymIncome, "paidOn" | "productName" | "amountReceivedPaise">[],
  range: FinanceRange,
): { name: string; amountPaise: number } | null {
  const totals = new Map<string, number>();
  for (const payment of inPaidRange(income, range)) {
    totals.set(payment.productName, (totals.get(payment.productName) ?? 0) + payment.amountReceivedPaise);
  }
  let best: { name: string; amountPaise: number } | null = null;
  for (const [name, amountPaise] of totals) {
    if (!best || amountPaise > best.amountPaise || (amountPaise === best.amountPaise && name.localeCompare(best.name) < 0)) {
      best = { name, amountPaise };
    }
  }
  return best;
}

export interface CategoryTotal {
  category: string;
  amountPaise: number;
}

export function categoryTotals(expenses: readonly Pick<Expense, "paidOn" | "category" | "amountPaise">[], range: FinanceRange): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const expense of inPaidRange(expenses, range)) {
    totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amountPaise);
  }
  return [...totals.entries()]
    .map(([category, amountPaise]) => ({ category, amountPaise }))
    .sort((left, right) => right.amountPaise - left.amountPaise || left.category.localeCompare(right.category));
}

export function activitiesCsv(rows: readonly FinanceActivity[]): string {
  const lines = ["Date,Name,Detail,Type,Method,Amount paise"];
  for (const row of rows) {
    lines.push(
      [row.paidOn, row.title, row.detail, row.kind, row.method ?? "", String(row.kind === "income" ? row.amountPaise : -row.amountPaise)]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}
