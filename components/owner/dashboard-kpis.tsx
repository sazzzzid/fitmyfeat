"use client";

import { QueryResult } from "@/components/layout/page-states";
import { Kpi } from "@/components/owner/dashboard-card";
import { useMemberList } from "@/components/owner/dashboard-queries";
import { newMembersThisMonth } from "@/components/owner/dashboard-summary";
import { formatCount } from "@/lib/format";

export function DashboardKpis() {
  const current = useMemberList("current");
  const active = useMemberList("active");
  const expiring = useMemberList("expiring");
  const queries = [current, active, expiring];

  return (
    <QueryResult
      isLoading={queries.some((query) => query.isLoading)}
      isError={queries.some((query) => query.isError)}
      error={queries.find((query) => query.isError)?.error}
      onRetry={() => queries.forEach((query) => void query.refetch())}
    >
      {current.data && active.data && expiring.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label="Active members"
            value={formatCount(active.data.members.length)}
            detail={`of ${formatCount(current.data.members.length)} members`}
          />
          <Kpi
            label="New members"
            value={formatCount(newMembersThisMonth(current.data.members, new Date()))}
            detail="This month"
          />
          <Kpi label="Expiring soon" value={formatCount(expiring.data.members.length)} detail="Next 7 days" />
          <Kpi label="Today's check-ins" value="—" detail="Check-in tracking isn't available yet" />
        </div>
      ) : null}
    </QueryResult>
  );
}
