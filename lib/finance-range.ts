/**
 * Mirrors the backend finance range and settlement month rules.
 * A range is inclusive, at most 366 days, and the start is not after the end.
 * A settlement month cannot be after the current UTC month.
 */

const DAY = /^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/;
const MONTH = /^[0-9]{4}-(?:0[1-9]|1[0-2])$/;
const DAY_MS = 86_400_000;
const MAX_DAYS = 366;

export interface FinanceRange {
  from: string;
  to: string;
}

export function isCalendarDay(value: string): boolean {
  if (!DAY.test(value)) {
    return false;
  }
  return new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
}

/** Null when the range can be sent. The backend still rejects an invalid range. */
export function financeRangeError(from: string, to: string): string | null {
  if (from === "" || to === "") {
    return "Enter a start and end date";
  }
  if (!isCalendarDay(from) || !isCalendarDay(to)) {
    return "Enter a valid date";
  }
  if (from > to) {
    return "The start date cannot be after the end date";
  }
  const start = new Date(`${from}T00:00:00.000Z`).getTime();
  const end = new Date(`${to}T00:00:00.000Z`).getTime();
  if ((end - start) / DAY_MS + 1 > MAX_DAYS) {
    return "The range can be at most 366 days";
  }
  return null;
}

/** The signed-in user's current month, used as the default report and ledger range. */
export function currentLocalMonthRange(now = new Date()): FinanceRange {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return { from: `${year}-${month}-01`, to: `${year}-${month}-${day}` };
}

/**
 * The same days of the previous month, from the 1st to today's day number.
 * A short previous month ends on its last day, so a partial month is never compared with a full one.
 */
export function previousPeriodRange(now = new Date()): FinanceRange {
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  const day = Math.min(now.getDate(), lastDay);
  const year = start.getFullYear();
  const month = String(start.getMonth() + 1).padStart(2, "0");
  return { from: `${year}-${month}-01`, to: `${year}-${month}-${String(day).padStart(2, "0")}` };
}

/** Settlement months are compared in UTC, matching the backend. */
export function currentUtcMonth(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function settlementMonthError(month: string, now = new Date()): string | null {
  if (!MONTH.test(month)) {
    return "Enter a month as YYYY-MM";
  }
  if (month > currentUtcMonth(now)) {
    return "Choose this month or an earlier month";
  }
  return null;
}
