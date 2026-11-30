import { isUtcDay, utcToday } from "@/components/owner/attendance-form";
import type { ClassSlot, GymClass } from "@/types/gym-class";

export const CLASS_INVALID = "Class values are not valid";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const WEEKDAY_LABEL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export const BOOKING_LABEL = {
  requested: "Requested",
  waiting: "Waiting",
  approved: "Approved",
  cancelled: "Cancelled",
  attended: "Attended",
  missed: "Missed",
} as const;

export function classCreate(input: {
  name: string;
  description: string;
  capacity: string;
  trainerId: string;
}): { name: string; description?: string; capacity: number; trainerId?: string } | { error: string } {
  const capacity = capacityValue(input.capacity);
  if (!isText(input.name, 80) || capacity === null) {
    return { error: CLASS_INVALID };
  }
  const body: { name: string; description?: string; capacity: number; trainerId?: string } = { name: input.name, capacity };
  if (input.description.length > 0) {
    if (!isText(input.description, 500)) {
      return { error: CLASS_INVALID };
    }
    body.description = input.description;
  }
  if (input.trainerId.length > 0) {
    if (!UUID.test(input.trainerId)) {
      return { error: CLASS_INVALID };
    }
    body.trainerId = input.trainerId;
  }
  return body;
}

export function classPatch(
  current: Pick<GymClass, "name" | "description" | "capacity" | "active" | "trainer">,
  draft: { name: string; description: string; capacity: string; trainerId: string; clearTrainer: boolean; active: boolean },
): { name?: string; description?: string | null; capacity?: number; trainerId?: string | null; active?: boolean } | { error: string } {
  const body: { name?: string; description?: string | null; capacity?: number; trainerId?: string | null; active?: boolean } = {};
  if (draft.name !== current.name) {
    if (!isText(draft.name, 80)) {
      return { error: CLASS_INVALID };
    }
    body.name = draft.name;
  }
  if (draft.description !== (current.description ?? "")) {
    if (draft.description.length === 0) {
      body.description = null;
    } else if (!isText(draft.description, 500)) {
      return { error: CLASS_INVALID };
    } else {
      body.description = draft.description;
    }
  }
  if (draft.capacity !== String(current.capacity)) {
    const capacity = capacityValue(draft.capacity);
    if (capacity === null) {
      return { error: CLASS_INVALID };
    }
    body.capacity = capacity;
  }
  if (draft.clearTrainer) {
    body.trainerId = null;
  } else if (draft.trainerId !== (current.trainer?.id ?? "")) {
    if (!UUID.test(draft.trainerId)) {
      return { error: CLASS_INVALID };
    }
    body.trainerId = draft.trainerId;
  }
  if (draft.active !== current.active) {
    body.active = draft.active;
  }
  if (Object.keys(body).length === 0) {
    return { error: CLASS_INVALID };
  }
  return body;
}

export interface SlotDraft {
  weekday: string;
  starts: string;
  ends: string;
}

export function slotsBody(rows: readonly SlotDraft[]): { slots: ClassSlot[] } | { error: string } {
  if (rows.length > 14) {
    return { error: CLASS_INVALID };
  }
  const slots: ClassSlot[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const weekday = Number(row.weekday);
    const starts = clock(row.starts);
    const ends = clock(row.ends);
    const key = `${weekday}:${starts ?? ""}`;
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || !starts || !ends || ends <= starts || seen.has(key)) {
      return { error: CLASS_INVALID };
    }
    seen.add(key);
    slots.push({ weekday, starts, ends });
  }
  return { slots };
}

export function classRange(from: string, to: string): { from: string; to: string } | { error: string } {
  if (!isUtcDay(from) || !isUtcDay(to)) {
    return { error: CLASS_INVALID };
  }
  const days = (Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / 86_400_000;
  if (days < 0 || days > 30) {
    return { error: CLASS_INVALID };
  }
  return { from, to };
}

export function shiftUtcDay(day: string, delta: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function defaultReportRange(now = new Date()): { from: string; to: string } {
  const to = utcToday(now);
  return { from: shiftUtcDay(to, -6), to };
}

function capacityValue(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const capacity = Number(value);
  return capacity >= 1 && capacity <= 100 ? capacity : null;
}

function clock(value: string): string | null {
  const match = /^(\d{2}:\d{2})/.exec(value);
  const time = match?.[1] ?? "";
  return TIME.test(time) ? time : null;
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}
