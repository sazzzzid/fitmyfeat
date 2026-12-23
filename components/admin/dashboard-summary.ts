import { auditActionLabel, formatAuditDetail } from "@/components/admin/audit-detail";
import type { AuditEntry } from "@/types/audit-log";
import type { AdminSubscription } from "@/features/subscriptions";
import type { PlatformStats } from "@/types/dashboard";

const GYM_STATUS_ROWS = [
  { key: "setupInProgressCount" as const, label: "Setup in progress" },
  { key: "pendingCount" as const, label: "Pending" },
  { key: "activeCount" as const, label: "Active" },
];

export function gymTotal(stats: PlatformStats): number {
  return stats.setupInProgressCount + stats.pendingCount + stats.activeCount;
}

export function gymTotalLabel(total: number): string {
  if (total === 0) {
    return "No gyms";
  }
  if (total === 1) {
    return "1 gym";
  }
  return `${total} gyms`;
}

export function gymOverviewRows(stats: PlatformStats): { label: string; value: number }[] {
  return GYM_STATUS_ROWS.map((row) => ({ label: row.label, value: stats[row.key] }));
}

export type DashboardRange = "today" | "7d" | "30d";

export const DASHBOARD_RANGES: { id: DashboardRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

function formatLocalDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Inclusive local calendar days for the history and audit requests. Snapshot counts do not use this. */
export function dashboardRangeDates(range: DashboardRange, now = new Date()): { from: string; to: string } {
  return { from: formatLocalDay(dashboardRangeStart(range, now)), to: formatLocalDay(now) };
}

/** Start of the selected window in local time. Counts on the dashboard stay current; this window filters activity. */
export function dashboardRangeStart(range: DashboardRange, now = new Date()): Date {
  const start = new Date(now);
  if (range === "today") {
    start.setHours(0, 0, 0, 0);
    return start;
  }
  const days = range === "7d" ? 6 : 29;
  start.setDate(start.getDate() - days);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function pendingApprovalTitle(count: number): string {
  if (count === 1) {
    return "1 gym is waiting for approval";
  }
  return `${count} gyms are waiting for approval`;
}

export function gymStatusDetail(key: "setupInProgressCount" | "pendingCount" | "activeCount", count: number): string {
  if (key === "setupInProgressCount") {
    return count === 1 ? "1 gym still in setup" : `${count} gyms still in setup`;
  }
  if (key === "pendingCount") {
    return count === 1 ? "1 gym waiting for review" : `${count} gyms waiting for review`;
  }
  return count === 1 ? "1 approved gym" : `${count} approved gyms`;
}

export function subscriptionIssuesTitle(count: number): string {
  if (count === 1) {
    return "1 subscription issue";
  }
  return `${count} subscription issues`;
}

const ISSUE_STATUSES = new Set<AdminSubscription["status"]>(["pending_payment", "failed"]);

export function subscriptionActiveCount(subscriptions: readonly AdminSubscription[]): number {
  return subscriptions.filter((item) => item.status === "active" || item.status === "trialing").length;
}

export function subscriptionIssueCount(subscriptions: readonly AdminSubscription[]): number {
  return subscriptions.filter((item) => ISSUE_STATUSES.has(item.status)).length;
}

export interface DashboardActionItem {
  id: string;
  title: string;
  description: string;
  buttonLabel: string;
  href: string;
}

export function actionRequiredItems(input: {
  pendingCount: number;
  subscriptionIssues: number;
  pendingHref: string | null;
  subscriptionsHref: string | null;
}): DashboardActionItem[] {
  const items: DashboardActionItem[] = [];
  if (input.pendingCount > 0 && input.pendingHref) {
    items.push({
      id: "pending-gyms",
      title: pendingApprovalTitle(input.pendingCount),
      description: "Review these gyms before activating them.",
      buttonLabel: "Review",
      href: input.pendingHref,
    });
  }
  if (input.subscriptionIssues > 0 && input.subscriptionsHref) {
    items.push({
      id: "subscription-issues",
      title: subscriptionIssuesTitle(input.subscriptionIssues),
      description: "Accounts requiring attention",
      buttonLabel: "View issues",
      href: input.subscriptionsHref,
    });
  }
  return items;
}

export interface ActivityPreview {
  id: string;
  title: string;
  detail: string;
  at: string;
}

const ACTIVITY_LIMIT = 8;

export function auditActivityPreview(
  entries: readonly AuditEntry[],
  options?: { range?: DashboardRange; now?: Date; limit?: number; scoped?: boolean },
): ActivityPreview[] {
  const range = options?.range ?? "30d";
  const now = options?.now ?? new Date();
  const start = dashboardRangeStart(range, now).getTime();
  const limit = options?.limit ?? ACTIVITY_LIMIT;
  return [...entries]
    .filter((entry) => {
      if (options?.scoped) {
        return true;
      }
      const at = new Date(entry.createdAt).getTime();
      return !Number.isNaN(at) && at >= start && at <= now.getTime();
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map((entry) => ({
      id: entry.id,
      title: auditActionLabel(entry.action),
      detail: formatAuditDetail(entry),
      at: entry.createdAt,
    }));
}

/** @deprecated Kept for tests that cover link copy wiring. */
export function countSupport(key: keyof PlatformStats, value: number): string {
  if (key === "userCount") {
    return value === 0 ? "No accounts" : "Registered accounts";
  }
  if (key === "pendingCount") {
    return value === 0 ? "None waiting" : "Waiting for approval";
  }
  if (key === "activeCount") {
    return value === 0 ? "None approved" : "Approved gyms";
  }
  return value === 0 ? "None in setup" : "Still filling in setup";
}

/** @deprecated */
export function pendingAttention(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  if (count === 1) {
    return "1 gym is waiting for approval.";
  }
  return `${count} gyms are waiting for approval.`;
}

/** @deprecated */
export function countAction(key: keyof PlatformStats, href: string | null): string | null {
  if (href === null) {
    return null;
  }
  if (key === "userCount") {
    return "View accounts";
  }
  if (key === "pendingCount") {
    return "Review pending";
  }
  return null;
}

/** @deprecated */
export function emphasizeCount(key: keyof PlatformStats, value: number): boolean {
  return key === "pendingCount" && value > 0;
}