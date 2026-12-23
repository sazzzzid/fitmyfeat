"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { AdminDashboardPanel, AdminKpiCard } from "@/components/layout/admin-dashboard-panel";
import { dashboardHref } from "@/components/admin/dashboard-links";
import {
  DASHBOARD_RANGES,
  dashboardRangeDates,
  actionRequiredItems,
  auditActivityPreview,
  gymStatusDetail,
  gymTotal,
  subscriptionActiveCount,
  subscriptionIssueCount,
  type DashboardRange,
} from "@/components/admin/dashboard-summary";
import { ErrorBlock, ForbiddenBlock } from "@/components/layout/page-states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getAuditLog } from "@/lib/api/audit-log";
import { getDashboard, getDashboardActivity } from "@/lib/api/dashboard";
import { queryKeys } from "@/lib/api/query-keys";
import { collectSubscriptions } from "@/lib/api/subscriptions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { formatCount, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardActivity, PlatformStats } from "@/types/dashboard";

function RangeControl({
  value,
  onChange,
}: {
  value: DashboardRange;
  onChange: (range: DashboardRange) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Activity range">
      {DASHBOARD_RANGES.map((range) => (
        <button
          key={range.id}
          type="button"
          aria-pressed={value === range.id}
          className={cn(
            "h-7 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors",
            value === range.id && "bg-muted text-foreground",
          )}
          onClick={() => onChange(range.id)}
        >
          {range.label}
        </button>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-live="polite">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-44 rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-52 rounded-xl" />
        <Skeleton className="h-52 rounded-xl" />
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

function NeedsAttention({
  items,
}: {
  items: ReturnType<typeof actionRequiredItems>;
}) {
  if (items.length === 0) {
    return (
      <AdminDashboardPanel title="All caught up">
        <p className="text-sm text-muted-foreground">No pending approvals or actions require your attention.</p>
      </AdminDashboardPanel>
    );
  }

  return (
    <AdminDashboardPanel title="Needs attention">
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-3 rounded-lg border border-primary-strong/30 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </div>
            <Link href={item.href} className="shrink-0 text-sm font-medium hover:underline">
              {item.buttonLabel} →
            </Link>
          </li>
        ))}
      </ul>
    </AdminDashboardPanel>
  );
}

function GymStatus({
  stats,
  pendingHref,
}: {
  stats: PlatformStats;
  pendingHref: string | null;
}) {
  if (gymTotal(stats) === 0) {
    return (
      <AdminDashboardPanel title="Gym status">
        <div className="space-y-3">
          <p className="text-sm font-medium">No gyms yet</p>
          <p className="text-sm text-muted-foreground">Create or approve your first gym to start managing the platform.</p>
          {pendingHref ? (
            <Link href={pendingHref} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              View gyms
            </Link>
          ) : null}
        </div>
      </AdminDashboardPanel>
    );
  }

  const cards = [
    {
      key: "setupInProgressCount" as const,
      label: "Setup in progress",
      value: stats.setupInProgressCount,
    },
    {
      key: "pendingCount" as const,
      label: "Pending approval",
      value: stats.pendingCount,
    },
    {
      key: "activeCount" as const,
      label: "Active",
      value: stats.activeCount,
    },
  ];

  return (
    <AdminDashboardPanel title="Gym status">
      <ul className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => {
          const pending = card.key === "pendingCount" && card.value > 0;
          return (
            <li
              key={card.key}
              className={cn(
                "rounded-lg border px-3 py-3",
                pending ? "border-primary-strong/35 bg-primary/5" : "border-border",
              )}
            >
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <p className={cn("mt-1 text-2xl font-semibold tabular-nums", pending && "text-primary-strong")}>
                {formatCount(card.value)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{gymStatusDetail(card.key, card.value)}</p>
              {pending && pendingHref ? (
                <Link href={pendingHref} className="mt-2 inline-block text-xs font-medium hover:underline">
                  Review pending gyms →
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </AdminDashboardPanel>
  );
}

function ActivityHistory({
  range,
  onChange,
  loading,
  error,
  onRetry,
  activity,
}: {
  range: DashboardRange;
  onChange: (range: DashboardRange) => void;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  activity: DashboardActivity | undefined;
}) {
  const rangeLabel = DASHBOARD_RANGES.find((item) => item.id === range)?.label ?? "7 days";
  const rows: readonly (readonly [string, number])[] = activity
    ? [
        ["Accounts created", activity.accountsCreated],
        ["Gyms submitted", activity.gymsSubmitted],
        ["Gyms activated", activity.gymsActivated],
        ["Subscriptions started", activity.subscriptionsStarted],
        ["Subscriptions expired", activity.subscriptionsExpired],
      ]
    : [];

  return (
    <AdminDashboardPanel
      title="Activity in this period"
      description={`${rangeLabel}. Reported by the activity endpoint. The cards above stay a current snapshot.`}
      action={<RangeControl value={range} onChange={onChange} />}
    >
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-3/4" />
        </div>
      ) : error ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map(([label, value]) => (
            <li key={label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
              <span className="text-sm text-muted-foreground">{label}</span>
              <span className="text-sm font-medium tabular-nums">{formatCount(value)}</span>
            </li>
          ))}
        </ul>
      )}
    </AdminDashboardPanel>
  );
}

function RecentActivity({
  loading,
  error,
  onRetry,
  entries,
  auditHref,
  rangeLabel,
}: {
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  entries: Parameters<typeof auditActivityPreview>[0];
  auditHref: string | null;
  rangeLabel: string;
}) {
  const preview = auditActivityPreview(entries, { scoped: true });

  return (
    <AdminDashboardPanel
      title="Recent activity"
      description={`Audit events for ${rangeLabel}.`}
      action={
        auditHref ? (
          <Link href={auditHref} className="text-xs font-medium hover:underline">
            View audit log →
          </Link>
        ) : null
      }
    >
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-3/4" />
        </div>
      ) : error ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : preview.length === 0 ? (
        <div className="space-y-1">
          <p className="text-sm font-medium">No recent activity</p>
          <p className="text-sm text-muted-foreground">Platform activity will appear here as actions occur.</p>
        </div>
      ) : (
        <ol className="space-y-0">
          {preview.map((event) => (
            <li key={event.id} className="flex gap-3 border-b border-border py-3 last:border-b-0 last:pb-0 first:pt-0">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <p className="text-sm font-medium">{event.title}</p>
                  <p className="shrink-0 text-xs tabular-nums text-muted-foreground">{formatRelativeTime(event.at)}</p>
                </div>
                <p className="text-sm text-muted-foreground">{event.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </AdminDashboardPanel>
  );
}

function QuickActions({ links }: { links: { label: string; href: string }[] }) {
  if (links.length === 0) {
    return null;
  }
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold tracking-tight">Quick actions</h2>
      <div className="flex flex-wrap gap-2">
        {links.map((link) => (
          <Link key={link.href + link.label} href={link.href} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            {link.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

function DashboardContent({
  stats,
  permissions,
  can,
  activeSubscriptions,
  subscriptionIssues,
  range,
  onRange,
  history,
  historyLoading,
  historyError,
  onRetryHistory,
  activity,
  activityLoading,
  activityError,
  onRetryActivity,
}: {
  stats: PlatformStats;
  permissions: readonly Permission[];
  can: (permission: Permission) => boolean;
  activeSubscriptions: number | null;
  subscriptionIssues: number;
  range: DashboardRange;
  onRange: (range: DashboardRange) => void;
  history: DashboardActivity | undefined;
  historyLoading: boolean;
  historyError: unknown;
  onRetryHistory: () => void;
  activity: Parameters<typeof auditActivityPreview>[0];
  activityLoading: boolean;
  activityError: unknown;
  onRetryActivity: () => void;
}) {
  const usersHref = dashboardHref("userCount", permissions);
  const pendingHref = dashboardHref("pendingCount", permissions);
  const canSubscriptions = can(PERMISSIONS.MANAGE_SUBSCRIPTIONS);
  const canAudit = can(PERMISSIONS.MANAGE_ROLES);
  const subscriptionsHref = canSubscriptions ? ROUTES.adminSubscriptions : null;

  const actions = actionRequiredItems({
    pendingCount: stats.pendingCount,
    subscriptionIssues,
    pendingHref,
    subscriptionsHref,
  });

  const quickLinks = useMemo(() => {
    const links: { label: string; href: string }[] = [];
    if (can(PERMISSIONS.REVIEW_GYMS)) {
      links.push({ label: "Review pending gyms", href: ROUTES.adminPendingReview });
    }
    if (can(PERMISSIONS.MANAGE_USERS)) {
      links.push({ label: "View users", href: ROUTES.adminUsers });
    }
    if (can(PERMISSIONS.MANAGE_SUBSCRIPTIONS)) {
      links.push({ label: "View subscriptions", href: ROUTES.adminSubscriptions });
    }
    if (can(PERMISSIONS.MANAGE_PLATFORM_FINANCE)) {
      links.push({ label: "View finance", href: ROUTES.adminFinance });
    }
    return links;
  }, [can]);

  const rangeLabel = DASHBOARD_RANGES.find((item) => item.id === range)?.label ?? "7 days";

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminKpiCard
          label="Total accounts"
          value={formatCount(stats.userCount)}
          support="Registered platform accounts"
          href={usersHref}
          action={usersHref ? "View accounts →" : null}
        />
        <AdminKpiCard
          label="Active gyms"
          value={formatCount(stats.activeCount)}
          support="Currently active gyms"
          prominent={stats.activeCount > 0}
        />
        <AdminKpiCard
          label="Pending gyms"
          value={formatCount(stats.pendingCount)}
          support="Awaiting approval"
          href={pendingHref}
          action={pendingHref ? "Review pending →" : null}
          prominent={stats.pendingCount > 0}
        />
        {canSubscriptions ? (
          <AdminKpiCard
            label="Active subscriptions"
            value={activeSubscriptions === null ? <Skeleton className="h-9 w-16" /> : formatCount(activeSubscriptions)}
            support="Currently active subscriptions"
            href={subscriptionsHref}
            action="View subscriptions →"
          />
        ) : null}
      </div>

      <ActivityHistory
        range={range}
        onChange={onRange}
        loading={historyLoading}
        error={historyError}
        onRetry={onRetryHistory}
        activity={history}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <GymStatus stats={stats} pendingHref={pendingHref} />
        <NeedsAttention items={actions} />
      </div>

      {canAudit ? (
        <RecentActivity
          loading={activityLoading}
          error={activityError}
          onRetry={onRetryActivity}
          entries={activity}
          auditHref={ROUTES.adminSecurityAudit}
          rangeLabel={rangeLabel}
        />
      ) : null}

      <QuickActions links={quickLinks} />
    </div>
  );
}

export function AdminDashboard() {
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const { can } = usePermissions();
  const permissions = user.data?.permissions ?? [];
  const canSubscriptions = can(PERMISSIONS.MANAGE_SUBSCRIPTIONS);
  const canAudit = can(PERMISSIONS.MANAGE_ROLES);
  const [range, setRange] = useState<DashboardRange>("7d");
  const dates = dashboardRangeDates(range);

  const stats = useQuery({ queryKey: queryKeys.dashboard, queryFn: getDashboard });
  const history = useQuery({
    queryKey: queryKeys.dashboardActivity(dates.from, dates.to),
    queryFn: () => getDashboardActivity(dates.from, dates.to),
    enabled: can(PERMISSIONS.VIEW_DASHBOARD),
  });
  const subscriptions = useQuery({
    queryKey: queryKeys.subscriptionsCollected,
    queryFn: () => collectSubscriptions(),
    enabled: canSubscriptions,
  });
  const audit = useQuery({
    queryKey: queryKeys.auditLogList("platform", dates.from, dates.to),
    queryFn: () => getAuditLog("platform", dates),
    enabled: canAudit,
  });

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([
      queryClient.refetchQueries({ queryKey: queryKeys.dashboard }),
      queryClient.refetchQueries({ queryKey: queryKeys.subscriptions }),
      queryClient.refetchQueries({ queryKey: queryKeys.auditLog }),
    ]).finally(() => setRefreshing(false));
  }, [queryClient]);

  const activeSubscriptions = subscriptions.data ? subscriptionActiveCount(subscriptions.data.subscriptions) : null;
  const subscriptionIssues = subscriptions.data ? subscriptionIssueCount(subscriptions.data.subscriptions) : 0;
  const activity = audit.data?.entries ?? [];

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-[1.75rem] leading-9 font-semibold tracking-tight">Dashboard</h1>
          <p className="max-w-xl text-sm text-muted-foreground">Platform overview and activity across your gyms.</p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={refreshing || stats.isFetching} onClick={onRefresh}>
          Refresh
        </Button>
      </header>

      {stats.isLoading ? (
        <DashboardSkeleton />
      ) : stats.isError && isStatus(stats.error, 403) ? (
        <ForbiddenBlock />
      ) : stats.isError ? (
        <ErrorBlock message={getErrorMessage(stats.error)} onRetry={() => void stats.refetch()} />
      ) : stats.data ? (
        <DashboardContent
          stats={stats.data}
          permissions={permissions}
          can={can}
          activeSubscriptions={activeSubscriptions}
          subscriptionIssues={subscriptionIssues}
          range={range}
          onRange={setRange}
          history={history.data}
          historyLoading={history.isLoading}
          historyError={history.isError ? history.error : null}
          onRetryHistory={() => void history.refetch()}
          activity={activity}
          activityLoading={canAudit && audit.isLoading}
          activityError={audit.isError ? audit.error : null}
          onRetryActivity={() => void audit.refetch()}
        />
      ) : null}
    </div>
  );
}