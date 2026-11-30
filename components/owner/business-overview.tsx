"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { hasAnyMemberCapability, memberCapabilities } from "@/components/owner/member-capabilities";
import {
  activityDetail,
  activityTitle,
  distributionLabel,
  memberScreenHref,
  notificationLabel,
} from "@/components/owner/business-overview-copy";
import { DashboardCard, Kpi } from "@/components/owner/dashboard-card";
import { ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { useCurrentUser } from "@/hooks/use-auth";
import { getGymOverview } from "@/lib/api/gym-overview";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDate, formatDateTime, formatDay } from "@/lib/format";
import type { GymOverview } from "@/types/gym-overview";

export function BusinessOverview() {
  const user = useCurrentUser();
  const canView = user.data ? memberCapabilities(user.data).view : false;
  const overview = useQuery({
    queryKey: queryKeys.gymOverview,
    queryFn: getGymOverview,
    enabled: canView,
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });

  if (!user.data) {
    return null;
  }
  if (!hasAnyMemberCapability(memberCapabilities(user.data)) || !canView) {
    return <ForbiddenBlock />;
  }

  return (
    <QueryResult
      isLoading={overview.isLoading}
      isError={overview.isError}
      error={overview.error}
      onRetry={() => void overview.refetch()}
    >
      {overview.data ? <OverviewBody overview={overview.data} /> : null}
    </QueryResult>
  );
}

function OverviewBody({ overview }: { overview: GymOverview }) {
  const name = overview.gymName?.trim() ? overview.gymName.trim() : "Unnamed gym";
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-lg font-semibold tracking-tight">{name}</p>
        <p className="text-sm text-muted-foreground">Updated {formatDateTime(overview.generatedAt)}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Active members" value={formatCount(overview.activeMembers)} detail="Membership still in effect" />
        <Kpi
          label="Inactive members"
          value={formatCount(overview.inactiveMembers)}
          detail="Missing, frozen, or expired"
        />
        <Kpi label="Left members" value={formatCount(overview.leftMembers)} detail="Not included in inactive" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Notifications overview={overview} />
        <Renewals overview={overview} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Registrations overview={overview} />
        <Expiring overview={overview} />
      </div>

      <Distribution overview={overview} />

      <div className="grid gap-6 lg:grid-cols-3">
        <RecordedSection recorded={overview.attendance.recorded} empty="Attendance is not recorded yet" title="Attendance">
          <p className="text-2xl font-semibold tabular-nums">{formatCount(overview.attendance.today)}</p>
          <p className="text-xs text-muted-foreground">Present today</p>
          <AttendanceMonth month={overview.attendance.month} />
        </RecordedSection>
        <RecordedSection recorded={overview.leads.recorded} empty="Leads are not recorded yet" title="Leads">
          <div className="grid grid-cols-2 gap-4">
            <Figure label="Enquiries" value={overview.leads.enquiries} />
            <Figure label="Conversions" value={overview.leads.conversions} />
          </div>
          <p className="text-xs text-muted-foreground">Enquiries exclude converted and lost leads.</p>
        </RecordedSection>
        <RecordedSection
          recorded={overview.classes.recorded}
          empty="Classes are not recorded yet"
          title="Classes"
          action={<span className="text-sm text-muted-foreground">{formatCount(overview.classes.upcoming.length)} upcoming</span>}
        >
          <NameList names={overview.classes.upcoming} empty="No upcoming classes." />
          <p className="text-xs text-muted-foreground">Next seven days. A booking does not send a message.</p>
        </RecordedSection>
      </div>

      <Trainers overview={overview} />
      <Activities overview={overview} />
    </div>
  );
}

function Notifications({ overview }: { overview: GymOverview }) {
  return (
    <DashboardCard title="Notifications">
      <ul>
        {overview.notifications.map((item) => (
          <li key={item.kind} className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm first:border-t-0 first:pt-0 last:pb-0">
            <span>{notificationLabel(item.kind)}</span>
            <span className={item.count > 0 ? "text-lg font-semibold tabular-nums" : "text-lg tabular-nums text-muted-foreground"}>
              {formatCount(item.count)}
            </span>
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}

function Registrations({ overview }: { overview: GymOverview }) {
  const registrations = overview.newRegistrations;
  return (
    <DashboardCard title="New registrations" action={<span className="text-sm text-muted-foreground">Last {registrations.days} days</span>}>
      <p className="text-sm text-muted-foreground">{formatCount(registrations.count)} members, excluding people who left</p>
      {registrations.members.length === 0 ? (
        <p className="text-sm text-muted-foreground">No new registrations.</p>
      ) : (
        <ul>
          {registrations.members.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm first:border-t-0 first:pt-0 last:pb-0">
              <Link href={memberScreenHref(member.fullName)} className="font-medium underline-offset-4 hover:underline">
                {member.fullName}
              </Link>
              <span className="shrink-0 text-muted-foreground">{formatDate(member.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function Expiring({ overview }: { overview: GymOverview }) {
  return (
    <DashboardCard title="Expiring memberships" action={<span className="text-sm text-muted-foreground">Next 7 days</span>}>
      {overview.expiringMemberships.length === 0 ? (
        <p className="text-sm text-muted-foreground">None end in the next 7 days.</p>
      ) : (
        <ul>
          {overview.expiringMemberships.map((membership) => (
            <li key={membership.memberId} className="border-t border-border py-3 text-sm first:border-t-0 first:pt-0 last:pb-0">
              <Link href={memberScreenHref(membership.fullName)} className="font-medium underline-offset-4 hover:underline">
                {membership.fullName}
              </Link>
              <p className="text-muted-foreground">
                {distributionLabel(membership.productName)}
                {membership.currentPeriodEnd ? ` · ends ${formatDate(membership.currentPeriodEnd)}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function Distribution({ overview }: { overview: GymOverview }) {
  const rows = overview.membershipDistribution;
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <DashboardCard title="Membership distribution">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No current members.</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => {
            const label = distributionLabel(row.productName);
            return (
              <li key={row.productName ?? "none"} className="space-y-2">
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="min-w-0 truncate">{label}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatCount(row.count)} {row.count === 1 ? "member" : "members"}
                  </span>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`${label}: ${row.count} of ${total} current members`}
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${barShare(row.count, total)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}

function Renewals({ overview }: { overview: GymOverview }) {
  return (
    <DashboardCard title="Renewals">
      <div className="grid grid-cols-2 gap-4">
        <Figure label="This month" value={overview.renewals.thisMonth} detail="Current UTC month" />
        <Figure label="Last 30 days" value={overview.renewals.last30Days} detail="Count only" />
      </div>
    </DashboardCard>
  );
}

function RecordedSection({
  title,
  recorded,
  empty,
  action,
  children,
}: {
  title: string;
  recorded: boolean;
  empty: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <DashboardCard title={title} action={recorded ? action : undefined}>
      {recorded ? children : <p className="text-sm text-muted-foreground">{empty}</p>}
    </DashboardCard>
  );
}

function Figure({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{formatCount(value)}</p>
      {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

function AttendanceMonth({ month }: { month: GymOverview["attendance"]["month"] }) {
  if (month.length === 0) {
    return <p className="text-sm text-muted-foreground">No days in this month.</p>;
  }
  const peak = Math.max(...month.map((row) => row.present), 0);
  return (
    <ul className="space-y-2">
      {month.map((row) => (
        <li key={row.day} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
          <span className="text-muted-foreground">{formatDay(row.day)}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${formatDay(row.day)}: ${row.present} present`}>
            <span className="block h-full rounded-full bg-primary" style={{ width: `${barShare(row.present, peak)}%` }} />
          </span>
          <span className="text-right tabular-nums">{formatCount(row.present)}</span>
        </li>
      ))}
    </ul>
  );
}

function barShare(value: number, peak: number): number {
  if (peak <= 0 || value <= 0) {
    return 0;
  }
  return Math.max(8, Math.round((value / peak) * 100));
}

function NameList({ names, empty }: { names: readonly string[]; empty: string }) {
  if (names.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="space-y-2">
      {names.map((name) => (
        <li key={name} className="text-sm">
          {name}
        </li>
      ))}
    </ul>
  );
}

function Trainers({ overview }: { overview: GymOverview }) {
  const trainers = overview.trainers;
  return (
    <DashboardCard title="Trainers">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Figure label="Trainers" value={trainers.trainerCount} />
        <Figure label="Active" value={trainers.activeTrainerCount} />
        <Figure label="Staff" value={trainers.staffCount} />
        <Figure label="Disabled" value={trainers.disabledStaffCount} />
      </div>
      {trainers.trainers.length === 0 ? (
        <p className="text-sm text-muted-foreground">No trainers.</p>
      ) : (
        <ul>
          {trainers.trainers.map((trainer) => (
            <li key={trainer.id} className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm last:pb-0">
              <span>{trainer.fullName}</span>
              {trainer.disabled ? <span className="text-muted-foreground">Disabled</span> : null}
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function Activities({ overview }: { overview: GymOverview }) {
  return (
    <DashboardCard title="Recent activity">
      {overview.recentActivities.length === 0 ? (
        <p className="text-sm text-muted-foreground">No recent activity.</p>
      ) : (
        <ul>
          {overview.recentActivities.map((activity) => {
            const detail = activityDetail(activity);
            return (
              <li key={`${activity.kind}:${activity.id}`} className="flex items-start justify-between gap-3 border-t border-border py-3 text-sm first:border-t-0 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium">{activityTitle(activity)}</p>
                  {detail ? <p className="text-muted-foreground">{detail}</p> : null}
                </div>
                <span className="shrink-0 text-muted-foreground">{formatDateTime(activity.createdAt)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}
