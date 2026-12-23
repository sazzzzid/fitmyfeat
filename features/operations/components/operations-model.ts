import type { OperationsDashboard } from "@/features/operations/types/operations";

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** A stored byte count, shown in the smallest unit that keeps the number readable. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const shown = (unit === 0 || value >= 10 ? value.toFixed(0) : value.toFixed(1)).replace(/\.0$/, "");
  return `${shown} ${BYTE_UNITS[unit]}`;
}

export function subscriptionRows(
  distribution: OperationsDashboard["subscriptionDistribution"],
): { label: string; gymCount: number }[] {
  return [
    ...distribution.plans.map((plan) => ({ label: plan.code, gymCount: plan.gymCount })),
    { label: "No active subscription", gymCount: distribution.none },
  ];
}

export function barWidth(gymCount: number, rows: readonly { gymCount: number }[]): string {
  const max = rows.reduce((highest, row) => Math.max(highest, row.gymCount), 0);
  if (max <= 0) {
    return "0%";
  }
  return `${Math.round((gymCount / max) * 100)}%`;
}

export const FEATURE_USAGE = [
  ["members", "Members"],
  ["staff", "Staff"],
  ["memberships", "Memberships"],
  ["expenses", "Expenses"],
  ["messages", "Messages"],
  ["subscriptions", "Subscriptions"],
] as const satisfies ReadonlyArray<readonly [keyof OperationsDashboard["featureUsage"], string]>;
