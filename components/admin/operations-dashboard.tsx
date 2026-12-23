"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminDashboardPanel, AdminKpiCard } from "@/components/layout/admin-dashboard-panel";
import { FEATURE_USAGE, barWidth, formatBytes, subscriptionRows } from "@/components/admin/operations-model";
import { ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusPill } from "@/components/layout/status-pill";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getDashboardOperations } from "@/lib/api/dashboard";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDateTime } from "@/lib/format";
import type { OperationsDashboard as OperationsSnapshot } from "@/types/dashboard";

function CountTile({ label, value, support }: { label: string; value: number; support: string }) {
  return <AdminKpiCard label={label} value={formatCount(value)} support={support} />;
}

function OperationsBody({ snapshot }: { snapshot: OperationsSnapshot }) {
  const plans = subscriptionRows(snapshot.subscriptionDistribution);
  const healthTone = (value: string) => (value === "up" ? "success" : "muted");

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <CountTile label="Total gyms" value={snapshot.totalGyms} support="Every registered organization" />
        <CountTile label="Active gyms" value={snapshot.activeGyms} support="Status is active" />
        <CountTile label="Inactive gyms" value={snapshot.inactiveGyms} support="Deactivated gyms" />
        <CountTile label="Suspended gyms" value={snapshot.suspendedGyms} support="Suspended gyms" />
        <CountTile label="Archived gyms" value={snapshot.archivedGyms} support="Archived gyms" />
        <CountTile label="New registrations" value={snapshot.newRegistrations} support="Submitted in the last 30 days" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <CountTile label="Total members" value={snapshot.totalMembers} support="Members who have not left" />
        <CountTile label="Total gym owners" value={snapshot.totalGymOwners} support="Accounts with the Gym_Owner role" />
        <CountTile label="Total staff users" value={snapshot.totalStaffUsers} support="Includes disabled staff" />
      </div>

      <AdminDashboardPanel title="Subscription distribution" description="Gyms on each plan. Prices are not shown.">
        <ul className="space-y-3">
          {plans.map((row) => (
            <li key={row.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="space-y-1">
                <p className="text-sm font-medium">{row.label}</p>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: barWidth(row.gymCount, plans) }} />
                </div>
              </div>
              <p className="text-sm tabular-nums text-muted-foreground">{formatCount(row.gymCount)} gyms</p>
            </li>
          ))}
        </ul>
      </AdminDashboardPanel>

      <AdminDashboardPanel title="Feature usage" description="How many gyms have used each module.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_USAGE.map(([key, label]) => (
            <div key={key} className="rounded-lg border border-border px-4 py-3">
              <p className="text-xs font-medium text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{formatCount(snapshot.featureUsage[key])}</p>
              <p className="text-xs text-muted-foreground">gyms</p>
            </div>
          ))}
        </div>
      </AdminDashboardPanel>

      <div className="grid gap-3 lg:grid-cols-3">
        <AdminDashboardPanel title="Storage usage" description="Logo files stored on the API server.">
          <p className="text-3xl font-semibold tabular-nums">{formatBytes(snapshot.storageUsage.bytes)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{formatCount(snapshot.storageUsage.fileCount)} files</p>
        </AdminDashboardPanel>
        <AdminDashboardPanel
          title="API usage"
          description="Requests handled by the current API process. These numbers reset when the API restarts."
        >
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Total</dt>
              <dd className="font-semibold tabular-nums">{formatCount(snapshot.apiUsage.totalRequests)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Success</dt>
              <dd className="font-semibold tabular-nums">{formatCount(snapshot.apiUsage.successCount)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Client errors</dt>
              <dd className="font-semibold tabular-nums">{formatCount(snapshot.apiUsage.clientErrorCount)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Server errors</dt>
              <dd className="font-semibold tabular-nums">{formatCount(snapshot.apiUsage.serverErrorCount)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Since {formatDateTime(snapshot.apiUsage.startedAt)}. Scope: {snapshot.apiUsage.scope}.
          </p>
        </AdminDashboardPanel>
        <AdminDashboardPanel title="System health">
          <div className="flex flex-wrap gap-2">
            <StatusPill label={`API ${snapshot.systemHealth.api}`} tone={healthTone(snapshot.systemHealth.api)} />
            <StatusPill
              label={`Database ${snapshot.systemHealth.database}`}
              tone={healthTone(snapshot.systemHealth.database)}
            />
          </div>
        </AdminDashboardPanel>
      </div>

      <AdminDashboardPanel title="Error monitoring" description="Newest server errors in this process, up to 20.">
        {snapshot.errorMonitoring.recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No application errors in this process.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Path</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {snapshot.errorMonitoring.recent.map((error) => (
                <TableRow key={`${error.occurredAt}-${error.method}-${error.path}-${error.statusCode}`}>
                  <TableCell className="whitespace-nowrap">{formatDateTime(error.occurredAt)}</TableCell>
                  <TableCell className="tabular-nums">{error.statusCode}</TableCell>
                  <TableCell>{error.method}</TableCell>
                  <TableCell className="max-w-md whitespace-normal">{error.path}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </AdminDashboardPanel>

      <AdminDashboardPanel title="Recent activities" description="Newest audit events.">
        {snapshot.recentActivities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent activity.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Target id</TableHead>
                <TableHead>Gym id</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {snapshot.recentActivities.map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell className="whitespace-nowrap">{formatDateTime(activity.createdAt)}</TableCell>
                  <TableCell>{activity.action}</TableCell>
                  <TableCell>{activity.targetType}</TableCell>
                  <TableCell className="max-w-40 truncate">{activity.targetId}</TableCell>
                  <TableCell className="max-w-40 truncate">{activity.gymId ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </AdminDashboardPanel>
    </div>
  );
}

export function OperationsDashboard() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && user.data.staff === undefined && can(PERMISSIONS.VIEW_DASHBOARD);
  const operations = useQuery({
    queryKey: queryKeys.dashboardOperations,
    queryFn: getDashboardOperations,
    enabled: allowed,
   
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const [refreshing, setRefreshing] = useState(false);

  function refresh() {
    setRefreshing(true);
    void operations.refetch().finally(() => setRefreshing(false));
  }

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-[1.75rem] leading-9 font-semibold tracking-tight">Platform operations</h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            How the platform is being used. This page does not show revenue or payments.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={!allowed || refreshing || operations.isFetching} onClick={refresh}>
          Refresh
        </Button>
      </header>
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed && operations.isPending ? <LoadingBlock /> : null}
      {allowed && operations.isError && isStatus(operations.error, 403) ? <ForbiddenBlock /> : null}
      {allowed && operations.isError && !isStatus(operations.error, 403) ? (
        <ErrorBlock message={getErrorMessage(operations.error)} onRetry={refresh} />
      ) : null}
      {allowed && !operations.isError && operations.data ? <OperationsBody snapshot={operations.data} /> : null}
    </div>
  );
}
