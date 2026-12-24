import { csvCell } from "@/lib/csv";
import type { FinanceRange } from "@/lib/finance-range";
import { addRupees, formatMonth } from "@/lib/format";
import type { Expense, GymIncome, GymTransaction, IncomeAction } from "@/features/gym-finance/types/finance";
import type { PaymentMethod } from "@/types/payment";

/** Rows added to a finance table each time Load more is pressed. */
export const ROW_STEP = 50;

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

function dayCount(range: FinanceRange): number {
  return Math.round((parseUtc(range.to).getTime() - parseUtc(range.from).getTime()) / 86_400_000) + 1;
}

/** From the 1st through a day of the same month, such as "this month so far" or a full month. */
function isWithinOneMonth(range: FinanceRange): boolean {
  return range.from.endsWith("-01") && range.from.slice(0, 7) === range.to.slice(0, 7);
}

/** The same dates last month for a range inside one month, otherwise the same number of days just before. */
export function comparisonRange(range: FinanceRange): FinanceRange {
  if (isWithinOneMonth(range)) {
    return { from: shiftMonths(range.from, -1), to: shiftMonths(range.to, -1) };
  }
  const previousEnd = addDays(range.from, -1);
  return { from: addDays(previousEnd, -(dayCount(range) - 1)), to: previousEnd };
}

export function comparisonLabel(range: FinanceRange): string {
  return isWithinOneMonth(range) ? "vs last month" : "vs previous period";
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
  /** How the payment was taken. Null for an expense. */
  action: IncomeAction | null;
  amount: number;
  memberId: string | null;
  listPrice: number | null;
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
      action: payment.action,
      amount: payment.amountReceived,
      memberId: payment.memberId,
      listPrice: payment.listPrice,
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
      method: expense.method ?? null,
      action: null,
      amount: expense.amount,
      memberId: null,
      listPrice: null,
      notes: expense.notes,
      category: expense.category,
    })),
  ];
}

/** Maps a `GET /gym-finance/transactions` row onto the row the finance tables and detail sheet show. */
export function transactionActivity(row: GymTransaction): FinanceActivity {
  if (row.kind === "income") {
    return {
      id: `income:${row.id}`,
      paymentId: row.id,
      kind: "income",
      paidOn: row.paidOn,
      createdAt: row.createdAt,
      title: row.memberName ?? "—",
      detail: row.productName ?? "—",
      method: row.method,
      action: row.action,
      amount: row.amount,
      memberId: row.memberId,
      listPrice: row.listPrice,
      notes: null,
      category: null,
    };
  }
  return {
    id: `expense:${row.id}`,
    paymentId: null,
    kind: "expense",
    paidOn: row.paidOn,
    createdAt: row.createdAt,
    title: row.category ?? "—",
    detail: row.notes && row.notes.length > 0 ? row.notes : "—",
    method: row.method ?? null,
    action: null,
    amount: row.amount,
    memberId: null,
    listPrice: null,
    notes: row.notes,
    category: row.category,
  };
}

export interface CashflowPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  net: number;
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
  income: readonly Pick<GymIncome, "paidOn" | "amountReceived">[],
  expenses: readonly Pick<Expense, "paidOn" | "amount">[],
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
        income: 0,
        expense: 0,
        net: 0,
      },
    ]),
  );
  for (const payment of income) {
    const key = bucket === "day" ? payment.paidOn : payment.paidOn.slice(0, 7);
    const point = points.get(key);
    if (point) {
      point.income = addRupees(point.income, payment.amountReceived);
    }
  }
  for (const expense of expenses) {
    const key = bucket === "day" ? expense.paidOn : expense.paidOn.slice(0, 7);
    const point = points.get(key);
    if (point) {
      point.expense = addRupees(point.expense, expense.amount);
    }
  }
  for (const point of points.values()) {
    point.net = addRupees(point.income, -point.expense);
  }
  return [...points.values()];
}

/** Daily bars up to about two months, monthly bars beyond that. */
export function chartBucket(range: FinanceRange): "day" | "month" {
  return dayCount(range) <= 62 ? "day" : "month";
}

export function seriesHasActivity(points: readonly CashflowPoint[]): boolean {
  return points.some((point) => point.income !== 0 || point.expense !== 0);
}

export interface MethodShare {
  method: PaymentMethod;
  amount: number;
  percent: number;
}

const METHOD_ORDER: readonly PaymentMethod[] = ["upi", "cash", "card"];

export function methodShares(
  income: readonly Pick<GymIncome, "paidOn" | "method" | "amountReceived">[],
  range: FinanceRange,
): { total: number; shares: MethodShare[] } {
  const totals = new Map<PaymentMethod, number>(METHOD_ORDER.map((method) => [method, 0]));
  for (const payment of inPaidRange(income, range)) {
    totals.set(payment.method, addRupees(totals.get(payment.method) ?? 0, payment.amountReceived));
  }
  const total = addRupees(...totals.values());
  return {
    total,
    shares: METHOD_ORDER.map((method) => ({
      method,
      amount: totals.get(method) ?? 0,
      percent: total === 0 ? 0 : Math.round(((totals.get(method) ?? 0) / total) * 100),
    })),
  };
}

export function highestCollectionDay(
  income: readonly Pick<GymIncome, "paidOn" | "amountReceived">[],
  range: FinanceRange,
): { paidOn: string; amount: number } | null {
  const totals = new Map<string, number>();
  for (const payment of inPaidRange(income, range)) {
    totals.set(payment.paidOn, addRupees(totals.get(payment.paidOn) ?? 0, payment.amountReceived));
  }
  let best: { paidOn: string; amount: number } | null = null;
  for (const [paidOn, amount] of totals) {
    if (!best || amount > best.amount || (amount === best.amount && paidOn > best.paidOn)) {
      best = { paidOn, amount };
    }
  }
  return best;
}

export function topPlan(
  income: readonly Pick<GymIncome, "paidOn" | "productName" | "amountReceived">[],
  range: FinanceRange,
): { name: string; amount: number } | null {
  const totals = new Map<string, number>();
  for (const payment of inPaidRange(income, range)) {
    totals.set(payment.productName, addRupees(totals.get(payment.productName) ?? 0, payment.amountReceived));
  }
  let best: { name: string; amount: number } | null = null;
  for (const [name, amount] of totals) {
    if (!best || amount > best.amount || (amount === best.amount && name.localeCompare(best.name) < 0)) {
      best = { name, amount };
    }
  }
  return best;
}

export interface CategoryTotal {
  category: string;
  amount: number;
}

export function categoryTotals(expenses: readonly Pick<Expense, "paidOn" | "category" | "amount">[], range: FinanceRange): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const expense of inPaidRange(expenses, range)) {
    totals.set(expense.category, addRupees(totals.get(expense.category) ?? 0, expense.amount));
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((left, right) => right.amount - left.amount || left.category.localeCompare(right.category));
}

export function activitiesCsv(rows: readonly FinanceActivity[]): string {
  const lines = ["Date,Name,Detail,Type,Method,Amount rupees"];
  for (const row of rows) {
    lines.push(
      [row.paidOn, row.title, row.detail, row.kind, row.method ?? "", String(row.kind === "income" ? row.amount : -row.amount)]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}
