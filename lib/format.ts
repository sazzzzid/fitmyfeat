import type { PlanLimit } from "@/types/plan-limit";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat("en-IN");

/** Every API amount is rupees with at most 2 decimals. `1000` is ₹1,000.00 and `9.99` is ₹9.99. */
export function formatRupees(rupees: number): string {
  return currency.format(rupees);
}

/** The largest amount the API accepts: ₹21,474,836.47. */
export const MAX_RUPEES = 21_474_836.47;

/** A typed rupee amount: digits with up to 2 decimals, no sign. */
export const RUPEES_PATTERN = /^\d+(\.\d{1,2})?$/;

/** A typed rupee amount as the number to send. `null` when it is not digits with up to 2 decimals. */
export function parseRupees(text: string): number | null {
  const value = text.trim();
  return RUPEES_PATTERN.test(value) ? Number(value) : null;
}

/**
 * Adds rupee amounts without floating-point drift (`0.1 + 0.2` is `0.3`): each amount is added in hundredths and
 * the sum is divided once. Use it only for totals shown on screen; the API's own totals win.
 */
export function addRupees(...amounts: readonly number[]): number {
  return amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100;
}

/** A rupee amount as form-data text, always with 2 decimals: `499.5` is `"499.50"`. */
export function rupeeText(amount: number): string {
  return amount.toFixed(2);
}

/** Whether an amount has at most 2 decimals, so the API accepts it (`1.5` yes, `1.555` no). */
export function hasAtMostTwoDecimals(amount: number): boolean {
  const hundredths = amount * 100;
  return Math.abs(hundredths - Math.round(hundredths)) < 1e-6;
}

/** Whether two rupee amounts are equal to the last decimal. */
export function sameRupees(left: number, right: number): boolean {
  return Math.round(left * 100) === Math.round(right * 100);
}

/** Text for a rupee input. Whole amounts stay whole. */
export function rupeeInput(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "";
  }
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

export function formatCount(value: number): string {
  return number.format(value);
}

export function formatLimit(value: PlanLimit): string {
  return value === null ? "Unlimited" : number.format(value);
}

/** Storage quota. `null` is unlimited and `0` is none. Larger values stay in MB. */
export function formatStorage(bytes: PlanLimit): string {
  if (bytes === null) {
    return "Unlimited";
  }
  if (bytes === 0) {
    return "None";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${storageNumber(bytes / 1024)} KB`;
  }
  return `${storageNumber(bytes / (1024 * 1024))} MB`;
}

function storageNumber(value: number): string {
  return (value >= 10 ? value.toFixed(0) : value.toFixed(1)).replace(/\.0$/, "");
}

const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

/** An ISO timestamp from the API, shown in the user's local time. */
export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

const indiaDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const indiaDayParts = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Kolkata",
});

/**
 * A membership end date. `currentPeriodEnd` is 23:59:59.999 India time (`...T18:29:59.999Z`), so it is shown in
 * Asia/Kolkata whatever the browser's time zone, or it would read as the next day west of India.
 */
export function formatPlanEnd(iso: string): string {
  return indiaDate.format(new Date(iso));
}

/** The India calendar day of an instant as `YYYY-MM-DD`. */
export function indiaDay(at: Date): string {
  return indiaDayParts.format(at);
}

const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Date and time for the audit log, so two events on the same day stay distinct. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

const calendarDay = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
const calendarMonth = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

/** A stored calendar date (`YYYY-MM-DD`). It is not shifted into another local day. */
export function formatDay(day: string): string {
  const parsed = utcDay(day);
  return parsed ? calendarDay.format(parsed) : day;
}

/** A settlement month (`YYYY-MM`), shown without shifting into another month. */
export function formatMonth(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) {
    return month;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  return calendarMonth.format(new Date(Date.UTC(year, monthIndex, 1)));
}

function utcDay(day: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return null;
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

/** Feature flags have no fixed catalog, so labels come from the key: `advanced_reports` → "Advanced reports". */
export function humanizeFlag(key: string): string {
  const words = key.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function formatDays(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

/** Compact relative time for dashboard activity (`10m ago`, `2h ago`). */
export function formatRelativeTime(iso: string, now = new Date()): string {
  const then = new Date(iso).getTime();
  const deltaMs = now.getTime() - then;
  if (Number.isNaN(then) || deltaMs < 0) {
    return "Just now";
  }
  const seconds = Math.floor(deltaMs / 1000);
  if (seconds < 60) {
    return "Just now";
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days}d ago`;
  }
  return formatDate(iso);
}