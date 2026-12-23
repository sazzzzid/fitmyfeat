import type { AttendanceCorrection } from "@/features/attendance/types/attendance";

export const ATTENDANCE_INVALID = "Attendance values are not valid";

export function utcToday(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function utcMonth(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

export function isUtcDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isUtcMonth(value: string): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

/** A datetime-local value or an ISO string, stored as UTC ISO. Blank stays unset. */
export function toIsoTimestamp(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

export function correctionRequest(input: {
  checkedIn: string;
  checkedOut: string;
  clearCheckedOut: boolean;
  note: string;
  clearNote: boolean;
}): AttendanceCorrection | { error: string } {
  const body: AttendanceCorrection = {};
  if (input.checkedIn.trim()) {
    const checkedInAt = toIsoTimestamp(input.checkedIn);
    if (!checkedInAt) {
      return { error: ATTENDANCE_INVALID };
    }
    body.checkedInAt = checkedInAt;
  }
  if (input.clearCheckedOut) {
    body.checkedOutAt = null;
  } else if (input.checkedOut.trim()) {
    const checkedOutAt = toIsoTimestamp(input.checkedOut);
    if (!checkedOutAt) {
      return { error: ATTENDANCE_INVALID };
    }
    body.checkedOutAt = checkedOutAt;
  }
  if (input.clearNote) {
    body.note = null;
  } else if (input.note.length > 0) {
    if (input.note.length > 200 || !/\S/.test(input.note)) {
      return { error: ATTENDANCE_INVALID };
    }
    body.note = input.note;
  }
  if (body.checkedInAt && typeof body.checkedOutAt === "string" && body.checkedOutAt < body.checkedInAt) {
    return { error: ATTENDANCE_INVALID };
  }
  if (body.checkedInAt === undefined && body.checkedOutAt === undefined && body.note === undefined) {
    return { error: ATTENDANCE_INVALID };
  }
  return body;
}
