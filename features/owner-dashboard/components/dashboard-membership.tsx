"use client";

import Link from "next/link";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { useMembershipPayments } from "@/features/owner-dashboard/api/owner-dashboard.hooks";
import { useMemberList, useMemberSummary } from "@/features/members";
import { membershipDistribution, monthlyMembershipActivity } from "@/features/owner-dashboard/components/dashboard-summary";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { usePermissions } from "@/lib/session/use-permissions";
import { formatCount } from "@/lib/format";

export function MembershipOverview() {
  const active = useMemberList("active");
  const plans = active.data ? membershipDistribution(active.data.members) : [];
  const total = plans.reduce((sum, plan) => sum + plan.count, 0);

  return (
    <DashboardCard title="Membership overview">
      <QueryResult
        isLoading={active.isLoading}
        isError={active.isError}
        error={active.error}
        onRetry={() => void active.refetch()}
      >
        {active.data && plans.length === 0 ? (
          <EmptyBlock
            title="No active memberships yet."
            description="Assign a membership to a member to see which plans are in use."
            action={
              <Link href={ROUTES.ownerMembers} className="text-sm underline-offset-4 hover:underline">
                Go to members
              </Link>
            }
          />
        ) : active.data ? (
          <ul className="space-y-4">
            {plans.map((plan) => (
              <li key={plan.name} className="space-y-2">
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="min-w-0 truncate">{plan.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatCount(plan.count)} {plan.count === 1 ? "member" : "members"}
                  </span>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`${plan.name}: ${plan.count} of ${total} active members`}
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(plan.count / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}

function ActivityRow({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <li className="flex items-baseline justify-between gap-4 py-3">
      <div>
        <p className="text-sm">{label}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </li>
  );
}

export function MembershipActivity() {
  const { can } = usePermissions();
  const summary = useMemberSummary();
  const payments = useMembershipPayments(can(PERMISSIONS.MANAGE_GYM_FINANCE));
  const monthly = payments.data ? monthlyMembershipActivity(payments.data.payments, new Date()) : null;

  return (
    <DashboardCard title="Membership activity">
      <QueryResult
        isLoading={summary.isLoading}
        isError={summary.isError}
        error={summary.error}
        onRetry={() => void summary.refetch()}
      >
        {summary.data ? (
          <ul className="divide-y divide-border">
            <ActivityRow
              label="New memberships"
              value={monthly ? formatCount(monthly.newMemberships) : "—"}
              detail="This month"
            />
            <ActivityRow
              label="Renewals"
              value={monthly ? formatCount(monthly.renewals) : "—"}
              detail="This month"
            />
            <ActivityRow label="Expiring soon" value={formatCount(summary.data.expiringSoon)} detail="7 days or less" />
            <ActivityRow label="Expired" value={formatCount(summary.data.expired)} detail="End date has passed" />
          </ul>
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}
