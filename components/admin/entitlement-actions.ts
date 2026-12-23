import type { OrganizationSubscription } from "@/features/subscriptions";

export function periodIsOpen(end: string | null, now = Date.now()): boolean {
  if (!end) {
    return false;
  }
  const time = new Date(end).getTime();
  return Number.isFinite(time) && time > now;
}

/** The newest trialing or active row whose period has not ended. History is already newest first. */
export function currentEntitlement(
  subscriptions: readonly OrganizationSubscription[],
  now = Date.now(),
): OrganizationSubscription | null {
  return (
    subscriptions.find(
      (row) => (row.status === "trialing" || row.status === "active") && periodIsOpen(row.currentPeriodEnd, now),
    ) ?? null
  );
}

export function resumableSubscription(
  subscriptions: readonly OrganizationSubscription[],
  now = Date.now(),
): OrganizationSubscription | null {
  return subscriptions.find((row) => row.status === "suspended" && periodIsOpen(row.currentPeriodEnd, now)) ?? null;
}

export const CHANGE_LABEL = {
  upgrade: "Upgrade",
  downgrade: "Downgrade",
  switch: "Switch",
} as const;
