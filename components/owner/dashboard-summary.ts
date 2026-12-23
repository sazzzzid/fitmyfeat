import { formatPlanEnd, indiaDay } from "@/lib/format";
import type { GymIncome } from "@/features/gym-finance";
import type { Member } from "@/features/members";

const DAY_MS = 86_400_000;

/** `YYYY-MM` in the user's local time, matching how `paidOn` dates are written. */
export function localMonthKey(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) {
    return "Good morning";
  }
  return hour < 17 ? "Good afternoon" : "Good evening";
}

/** The first word of the display name, or null when there is none. */
export function firstName(displayName: string | undefined): string | null {
  const first = displayName?.trim().split(/\s+/)[0];
  return first && first.length > 0 ? first : null;
}

/** Counts members created in the current month. The API has no "new this month" filter. */
export function newMembersThisMonth(members: readonly Member[], now: Date): number {
  const month = localMonthKey(now);
  return members.filter((member) => localMonthKey(new Date(member.createdAt)) === month).length;
}

export interface PlanCount {
  name: string;
  count: number;
}

/** Counts members per membership product name, largest first. Members without a membership are skipped. */
export function membershipDistribution(members: readonly Member[]): PlanCount[] {
  const counts = new Map<string, number>();
  for (const member of members) {
    if (member.membership) {
      const name = member.membership.productName;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Memberships started and renewed this month, from the payments recorded by assign and renew. */
export function monthlyMembershipActivity(
  income: readonly GymIncome[],
  now: Date,
): { newMemberships: number; renewals: number } {
  const month = localMonthKey(now);
  let newMemberships = 0;
  let renewals = 0;
  for (const payment of income) {
    if (payment.paidOn.slice(0, 7) !== month) {
      continue;
    }
    if (payment.action === "assign") {
      newMemberships += 1;
    } else if (payment.action === "renew") {
      renewals += 1;
    }
  }
  return { newMemberships, renewals };
}

export interface ExpiringRow {
  id: string;
  fullName: string;
  planName: string;
  endsAt: string;
}

/** The soonest-ending memberships first. The API already limits the list to the next 7 days. */
export function expiringRows(members: readonly Member[], limit: number): ExpiringRow[] {
  const rows: ExpiringRow[] = [];
  for (const member of members) {
    if (member.membership) {
      rows.push({
        id: member.id,
        fullName: member.fullName,
        planName: member.membership.productName,
        endsAt: member.membership.currentPeriodEnd,
      });
    }
  }
  return rows.sort((a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime()).slice(0, limit);
}

/** Whole India calendar days from `now` to the end, so a plan ending tonight at 23:59:59.999 IST is "Today". */
export function expiryLabel(iso: string, now: Date): string {
  const days = Math.round((Date.parse(indiaDay(new Date(iso))) - Date.parse(indiaDay(now))) / DAY_MS);
  if (days === 0) {
    return "Today";
  }
  return days === 1 ? "Tomorrow" : formatPlanEnd(iso);
}

export interface ActivityEvent {
  id: string;
  at: string;
  text: string;
}

function paymentText(payment: GymIncome): string {
  switch (payment.action) {
    case "assign":
      return `${payment.memberName} joined ${payment.productName} membership`;
    case "renew":
      return `${payment.memberName} renewed ${payment.productName} membership`;
    case "switch":
      return `${payment.memberName} switched to ${payment.productName} membership`;
  }
}

/** Newest first. Built from member sign-ups and membership payments. No amounts are shown. */
export function recentActivity(
  members: readonly Member[],
  income: readonly GymIncome[],
  limit: number,
): ActivityEvent[] {
  const events: ActivityEvent[] = [
    ...members.map((member) => ({
      id: `member-${member.id}`,
      at: member.createdAt,
      text: `New member registered: ${member.fullName}`,
    })),
    ...income.map((payment) => ({
      id: `payment-${payment.id}`,
      at: payment.createdAt,
      text: paymentText(payment),
    })),
  ];
  return events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, limit);
}

/** Null when there is no earlier amount to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 100);
}
