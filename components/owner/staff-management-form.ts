import { isUtcDay, utcToday } from "@/components/owner/attendance-form";
import type { StaffProfilePatch, StaffShift } from "@/types/staff";

export const STAFF_INVALID = "Staff values are not valid";

export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

const WEEKDAY_LABEL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const CLOCK = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export function weekdayLabel(weekday: number): string {
  return WEEKDAY_LABEL[weekday] ?? String(weekday);
}

export function profilePatch(
  current: { phone: string | null; bio: string | null },
  draft: { phone: string; bio: string },
): StaffProfilePatch | { error: string } {
  const body: StaffProfilePatch = {};
  const phone = changedText(draft.phone, current.phone, 40);
  const bio = changedText(draft.bio, current.bio, 500);
  if (phone === "invalid" || bio === "invalid") {
    return { error: STAFF_INVALID };
  }
  if (phone !== "same") {
    body.phone = phone;
  }
  if (bio !== "same") {
    body.bio = bio;
  }
  if (body.phone === undefined && body.bio === undefined) {
    return { error: STAFF_INVALID };
  }
  return body;
}

export interface ShiftDraft {
  weekday: number;
  enabled: boolean;
  starts: string;
  ends: string;
}

export function emptyShiftWeek(shifts: readonly StaffShift[]): ShiftDraft[] {
  return WEEKDAYS.map((weekday) => {
    const saved = shifts.find((shift) => shift.weekday === weekday);
    return {
      weekday,
      enabled: saved !== undefined,
      starts: saved?.starts ?? "09:00",
      ends: saved?.ends ?? "17:00",
    };
  });
}

export function shiftsBody(rows: readonly ShiftDraft[]): { shifts: StaffShift[] } | { error: string } {
  const shifts: StaffShift[] = [];
  for (const row of rows) {
    if (!row.enabled) {
      continue;
    }
    const starts = clock(row.starts);
    const ends = clock(row.ends);
    if (!Number.isInteger(row.weekday) || row.weekday < 0 || row.weekday > 6 || !starts || !ends || ends <= starts) {
      return { error: STAFF_INVALID };
    }
    shifts.push({ weekday: row.weekday, starts, ends });
  }
  if (shifts.length > 7 || new Set(shifts.map((shift) => shift.weekday)).size !== shifts.length) {
    return { error: STAFF_INVALID };
  }
  return { shifts };
}

export function leaveBody(input: {
  startsOn: string;
  endsOn: string;
  reason: string;
}): { startsOn: string; endsOn: string; reason: string } | { error: string } {
  if (!isUtcDay(input.startsOn) || !isUtcDay(input.endsOn) || input.endsOn < input.startsOn) {
    return { error: STAFF_INVALID };
  }
  if (input.reason.length < 1 || input.reason.length > 200 || !/\S/.test(input.reason)) {
    return { error: STAFF_INVALID };
  }
  return { startsOn: input.startsOn, endsOn: input.endsOn, reason: input.reason };
}

export function staffAttendanceBody(input: {
  day: string;
  status: string;
}): { day: string; status: "present" | "absent" } | { error: string } {
  if (!isUtcDay(input.day) || (input.status !== "present" && input.status !== "absent")) {
    return { error: STAFF_INVALID };
  }
  return { day: input.day, status: input.status };
}

export function todayUtc(): string {
  return utcToday();
}

function changedText(draft: string, current: string | null, max: number): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) {
    return "same";
  }
  if (draft.length === 0) {
    return null;
  }
  if (draft.length > max || !/\S/.test(draft)) {
    return "invalid";
  }
  return draft;
}

function clock(value: string): string | null {
  const match = /^(\d{2}:\d{2})/.exec(value);
  const time = match?.[1] ?? "";
  return CLOCK.test(time) ? time : null;
}
