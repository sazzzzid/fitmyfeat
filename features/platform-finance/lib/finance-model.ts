import { csvCell } from "@/lib/csv";
import type { FinanceRange } from "@/lib/finance-range";
import type { ChargeStatus, PlatformCharge } from "@/features/platform-finance/types/platform-finance";
import type { AdminSubscription } from "@/features/subscriptions";

export type ChargeFilter = ChargeStatus | "all";

export interface FinanceFilters {
  from: string;
  to: string;
  status: ChargeFilter;
  gymId: string;
}

export const ALL_GYMS = "all";

export function defaultFinanceFilters(range: FinanceRange): FinanceFilters {
  return { from: range.from, to: range.to, status: "all", gymId: ALL_GYMS };
}

/** Names and plans come from the subscriptions list. A charge only carries ids. */
export interface FinanceLookups {
  gymNames: ReadonlyMap<string, string | null>;
  planNames: ReadonlyMap<string, string>;
}

export function buildLookups(subscriptions: readonly AdminSubscription[]): FinanceLookups {
  const gymNames = new Map<string, string | null>();
  const planNames = new Map<string, string>();
  for (const subscription of subscriptions) {
    const name = subscription.gymName?.trim() ? subscription.gymName.trim() : null;
    if (!gymNames.has(subscription.gymId) || (gymNames.get(subscription.gymId) === null && name !== null)) {
      gymNames.set(subscription.gymId, name);
    }
    planNames.set(subscription.id, subscription.planName);
  }
  return { gymNames, planNames };
}

export function shortId(id: string): string {
  return id.length > 8 ? id.slice(0, 8) : id;
}

export function gymLabel(gymId: string, lookups: FinanceLookups): string {
  if (!lookups.gymNames.has(gymId)) {
    return "Unknown gym";
  }
  return lookups.gymNames.get(gymId) ?? "Unnamed gym";
}

export function subscriptionLabel(subscriptionId: string, lookups: FinanceLookups): string {
  return lookups.planNames.get(subscriptionId) ?? "Subscription";
}

/** The signed-in user's calendar day for a timestamp, as `YYYY-MM-DD`. */
export function localDay(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function filterCharges(
  charges: readonly PlatformCharge[],
  filters: Pick<FinanceFilters, "from" | "to" | "gymId">,
): PlatformCharge[] {
  return charges.filter((charge) => {
    if (filters.gymId !== ALL_GYMS && charge.gymId !== filters.gymId) {
      return false;
    }
    const day = localDay(charge.recordedAt);
    return day >= filters.from && day <= filters.to;
  });
}

/** Blank when the charge has no gym name. */
export function chargeGymName(charge: Pick<PlatformCharge, "gymName">): string {
  return charge.gymName ?? "";
}

export function gymOptions(charges: readonly Pick<PlatformCharge, "gymId" | "gymName">[]): { value: string; label: string }[] {
  const byId = new Map<string, string>();
  for (const charge of charges) {
    if (byId.has(charge.gymId)) {
      continue;
    }
    const name = charge.gymName?.trim();
    byId.set(charge.gymId, name ? name : shortId(charge.gymId));
  }
  const options = [...byId.entries()].map(([value, label]) => ({ value, label }));
  options.sort((left, right) => left.label.localeCompare(right.label) || left.value.localeCompare(right.value));
  return [{ value: ALL_GYMS, label: "All gyms" }, ...options];
}

export function paymentCountLabel(count: number): string {
  return count === 1 ? "1 payment" : `${count} payments`;
}

/** CSV of the rows the payments table is showing. Amounts stay in paise. A null gym name is an empty cell. */
export function chargesCsv(charges: readonly PlatformCharge[]): string {
  const lines = [
    "Recorded at,Gym,Gym id,Subscription,Subscription id,Amount paise,Commission paise,Commission percent,Status,Refunded at",
  ];
  for (const charge of charges) {
    lines.push(
      [
        charge.recordedAt,
        chargeGymName(charge),
        charge.gymId,
        charge.planName,
        charge.subscriptionId,
        String(charge.amount),
        String(charge.commission),
        String(charge.commissionPercent),
        charge.status,
        charge.refundedAt ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}
