"use client";

import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { useMembershipPayments } from "@/features/owner-dashboard/api/owner-dashboard.hooks";
import { useMemberList } from "@/features/members";
import { recentActivity } from "@/features/owner-dashboard/components/dashboard-summary";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { formatDateTime } from "@/lib/format";

const EVENT_LIMIT = 6;

export function RecentActivity() {
  const { can } = usePermissions();
  const members = useMemberList("current");
  const payments = useMembershipPayments(can(PERMISSIONS.MANAGE_GYM_FINANCE));
  const events = members.data
    ? recentActivity(members.data.members, payments.data?.payments ?? [], EVENT_LIMIT)
    : [];

  return (
    <DashboardCard title="Recent activity">
      <QueryResult
        isLoading={members.isLoading}
        isError={members.isError}
        error={members.error}
        onRetry={() => void members.refetch()}
      >
        {members.data && events.length === 0 ? (
          <EmptyBlock title="No activity yet." description="New members and memberships appear here." />
        ) : members.data ? (
          <ul className="divide-y divide-border">
            {events.map((event) => (
              <li key={event.id} className="space-y-0.5 py-3">
                <p className="text-sm">{event.text}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{formatDateTime(event.at)}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}
