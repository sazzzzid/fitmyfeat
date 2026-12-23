import { isUtcDay } from "@/features/attendance";
import type { MarketingChannel, MarketingOffer, MarketingSettings } from "@/features/marketing/types/marketing";

export const MARKETING_INVALID = "Marketing values are not valid";

const CHANNELS = ["whatsapp", "sms", "email"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function flagPatch<Key extends string>(current: Record<Key, boolean>, draft: Record<Key, boolean>): Partial<Record<Key, boolean>> | { error: string } {
  const body: Partial<Record<Key, boolean>> = {};
  for (const key of Object.keys(current) as Key[]) {
    if (draft[key] !== current[key]) body[key] = draft[key];
  }
  return Object.keys(body).length > 0 ? body : { error: MARKETING_INVALID };
}

export function referralPatch(
  current: MarketingSettings["referral"],
  draft: { enabled: boolean; rewardPoints: string },
): { enabled?: boolean; rewardPoints?: number } | { error: string } {
  const body: { enabled?: boolean; rewardPoints?: number } = {};
  if (draft.enabled !== current.enabled) body.enabled = draft.enabled;
  if (draft.rewardPoints !== String(current.rewardPoints)) {
    const points = integer(draft.rewardPoints, 0, 10000);
    if (points === null) return { error: MARKETING_INVALID };
    body.rewardPoints = points;
  }
  return Object.keys(body).length > 0 ? body : { error: MARKETING_INVALID };
}

export function renewalPatch(
  current: MarketingSettings["renewals"],
  draft: { enabled: boolean; daysBefore: string; channel: string; body: string },
): { enabled?: boolean; daysBefore?: number; channel?: MarketingChannel; body?: string | null } | { error: string } {
  const body: { enabled?: boolean; daysBefore?: number; channel?: MarketingChannel; body?: string | null } = {};
  if (draft.enabled !== current.enabled) body.enabled = draft.enabled;
  if (draft.daysBefore !== String(current.daysBefore)) {
    const days = integer(draft.daysBefore, 1, 30);
    if (days === null) return { error: MARKETING_INVALID };
    body.daysBefore = days;
  }
  const channel = channelChange(draft.channel, current.channel);
  const copy = textChange(draft.body, current.body, 500);
  if (channel === "invalid" || copy === "invalid") return { error: MARKETING_INVALID };
  if (channel !== "same") body.channel = channel;
  if (copy !== "same") body.body = copy;
  return Object.keys(body).length > 0 ? body : { error: MARKETING_INVALID };
}

export function birthdayPatch(
  current: MarketingSettings["birthdays"],
  draft: { enabled: boolean; channel: string; body: string },
): { enabled?: boolean; channel?: MarketingChannel; body?: string | null } | { error: string } {
  const body: { enabled?: boolean; channel?: MarketingChannel; body?: string | null } = {};
  if (draft.enabled !== current.enabled) body.enabled = draft.enabled;
  const channel = channelChange(draft.channel, current.channel);
  const copy = textChange(draft.body, current.body, 500);
  if (channel === "invalid" || copy === "invalid") return { error: MARKETING_INVALID };
  if (channel !== "same") body.channel = channel;
  if (copy !== "same") body.body = copy;
  return Object.keys(body).length > 0 ? body : { error: MARKETING_INVALID };
}

export function offerCreate(input: { name: string; description: string; percentOff: string; startsOn: string; endsOn: string; active: boolean }) {
  const name = text(input.name, 80);
  const percentOff = integer(input.percentOff, 1, 100);
  if (!name || percentOff === null || !datesOk(input.startsOn, input.endsOn)) return { error: MARKETING_INVALID };
  const description = input.description.length === 0 ? undefined : text(input.description, 300);
  if (input.description.length > 0 && !description) return { error: MARKETING_INVALID };
  return {
    name,
    percentOff,
    ...(description ? { description } : {}),
    ...(input.startsOn ? { startsOn: input.startsOn } : {}),
    ...(input.endsOn ? { endsOn: input.endsOn } : {}),
    ...(input.active ? {} : { active: false }),
  };
}

export function offerPatch(
  current: MarketingOffer,
  draft: { name: string; description: string; percentOff: string; startsOn: string; endsOn: string; active: boolean },
) {
  const body: { name?: string; description?: string | null; percentOff?: number; startsOn?: string | null; endsOn?: string | null; active?: boolean } = {};
  if (draft.name !== current.name) {
    const name = text(draft.name, 80);
    if (!name) return { error: MARKETING_INVALID };
    body.name = name;
  }
  if (draft.percentOff !== String(current.percentOff)) {
    const percentOff = integer(draft.percentOff, 1, 100);
    if (percentOff === null) return { error: MARKETING_INVALID };
    body.percentOff = percentOff;
  }
  const description = textChange(draft.description, current.description, 300);
  const startsOn = dateChange(draft.startsOn, current.startsOn);
  const endsOn = dateChange(draft.endsOn, current.endsOn);
  if (description === "invalid" || startsOn === "invalid" || endsOn === "invalid") return { error: MARKETING_INVALID };
  if (description !== "same") body.description = description;
  if (startsOn !== "same") body.startsOn = startsOn;
  if (endsOn !== "same") body.endsOn = endsOn;
  if (draft.active !== current.active) body.active = draft.active;
  const nextStart = startsOn === "same" ? current.startsOn : startsOn;
  const nextEnd = endsOn === "same" ? current.endsOn : endsOn;
  if (nextStart && nextEnd && nextEnd < nextStart) return { error: MARKETING_INVALID };
  return Object.keys(body).length > 0 ? body : { error: MARKETING_INVALID };
}

export function couponCreate(input: { code: string; percentOff: string; maxUses: string }) {
  const code = input.code.trim().toUpperCase();
  const percentOff = integer(input.percentOff, 1, 100);
  if (!/^[A-Z0-9]{3,20}$/.test(code) || percentOff === null) return { error: MARKETING_INVALID };
  if (input.maxUses.trim().length === 0) return { code, percentOff };
  const maxUses = integer(input.maxUses, 1, 10000);
  return maxUses === null ? { error: MARKETING_INVALID } : { code, percentOff, maxUses };
}

export function pointsChange(value: string): number | { error: string } {
  const points = integer(value, -10000, 10000);
  return points === null || points === 0 ? { error: MARKETING_INVALID } : points;
}

export function birthdayDate(month: string, day: string): { month: number; day: number } | { error: string } {
  const monthNumber = integer(month, 1, 12);
  const dayNumber = integer(day, 1, 31);
  if (monthNumber === null || dayNumber === null) return { error: MARKETING_INVALID };
  const probe = new Date(Date.UTC(2024, monthNumber - 1, dayNumber));
  return probe.getUTCMonth() === monthNumber - 1 ? { month: monthNumber, day: dayNumber } : { error: MARKETING_INVALID };
}

export function campaignBody(input: { name: string; channel: string; body: string; audience: string }, audiences: readonly string[]) {
  const name = text(input.name, 80);
  const copy = text(input.body, 500);
  if (!name || !copy || !isChannel(input.channel) || !audiences.includes(input.audience)) return { error: MARKETING_INVALID };
  return { name, channel: input.channel, body: copy, audience: input.audience };
}

export function challengeBody(input: { name: string; goal: string; startsOn: string; endsOn: string }) {
  const name = text(input.name, 80);
  const goal = text(input.goal, 200);
  if (!name || !goal || !isUtcDay(input.startsOn) || !isUtcDay(input.endsOn) || input.endsOn < input.startsOn) {
    return { error: MARKETING_INVALID };
  }
  return { name, goal, startsOn: input.startsOn, endsOn: input.endsOn };
}

export function memberId(value: string): string | { error: string } {
  return UUID.test(value) ? value : { error: MARKETING_INVALID };
}

export function referralBody(input: { referrerId: string; referredName: string; referredContact: string }) {
  const referrerId = memberId(input.referrerId);
  const referredName = text(input.referredName, 80);
  const referredContact = text(input.referredContact, 80);
  if (typeof referrerId !== "string" || !referredName || !referredContact) return { error: MARKETING_INVALID };
  return { referrerId, referredName, referredContact };
}

export function progressValue(value: string): number | { error: string } {
  const progress = integer(value, 0, 100000);
  return progress === null ? { error: MARKETING_INVALID } : progress;
}

export function rewardBody(input: { name: string; pointsCost: string }) {
  const name = text(input.name, 80);
  const pointsCost = integer(input.pointsCost, 1, 100000);
  return name && pointsCost !== null ? { name, pointsCost } : { error: MARKETING_INVALID };
}

function channelChange(draft: string, current: string): MarketingChannel | "same" | "invalid" {
  if (draft === current) return "same";
  return isChannel(draft) ? draft : "invalid";
}

function textChange(draft: string, current: string | null, max: number): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) return "same";
  if (draft.length === 0) return null;
  const value = text(draft, max);
  return value ?? "invalid";
}

function dateChange(draft: string, current: string | null): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) return "same";
  if (draft.length === 0) return null;
  return isUtcDay(draft) ? draft : "invalid";
}

function datesOk(startsOn: string, endsOn: string): boolean {
  if (startsOn && !isUtcDay(startsOn)) return false;
  if (endsOn && !isUtcDay(endsOn)) return false;
  return !startsOn || !endsOn || endsOn >= startsOn;
}

function isChannel(value: string): value is MarketingChannel {
  return (CHANNELS as readonly string[]).includes(value);
}

function text(value: string, max: number): string | null {
  return value.length >= 1 && value.length <= max && /[^\s]/.test(value) ? value : null;
}

function integer(value: string, min: number, max: number): number | null {
  if (!/^-?\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}
