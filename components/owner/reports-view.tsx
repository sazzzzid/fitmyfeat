"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { DashboardCard, Kpi } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/use-auth";
import { getReports } from "@/lib/api/reports";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDateTime, formatDay } from "@/lib/format";
import type { GymReports } from "@/types/reports";

export function ReportsView() {
  const user = useCurrentUser();
  const canView = user.data ? memberCapabilities(user.data).view : false;
  const reports = useQuery({ queryKey: queryKeys.reports, queryFn: getReports, enabled: canView, retry: false });

  if (!user.data || !canView) return null;

  return (
    <QueryResult isLoading={reports.isLoading} isError={reports.isError} error={reports.error} onRetry={() => void reports.refetch()}>
      {reports.data ? <ReportBody report={reports.data} /> : null}
    </QueryResult>
  );
}

function ReportBody({ report }: { report: GymReports }) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Generated {formatDateTime(report.generatedAt)}. This is the current snapshot. A chosen day or range stays on Attendance, Leads, and Classes.</p>
      <div className="flex flex-wrap gap-2">
        <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={ROUTES.ownerAttendance}>Attendance reports</Link>
        <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={ROUTES.ownerLeads}>Lead conversion</Link>
        <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={ROUTES.ownerClasses}>Class report</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <Kpi label="Members" value={formatCount(report.members.total)} detail="Active, inactive, and left" />
        <Kpi label="Active" value={formatCount(report.members.active)} detail="Membership in effect" />
        <Kpi label="Inactive" value={formatCount(report.members.inactive)} detail="Missing, frozen, or expired" />
        <Kpi label="Left" value={formatCount(report.members.left)} detail="Included in the total" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <DashboardCard title="Plans">
          <p className="text-sm text-muted-foreground">Staying members only. A plan with nobody on it is omitted.</p>
          <PlanBars plans={report.membership.plans} />
        </DashboardCard>
        <DashboardCard title="Renewals">
          <p className="text-sm text-muted-foreground">Membership payments whose action is renew. There is no amount.</p>
          <div className="grid grid-cols-2 gap-4">
            <Figure label="This month" value={formatCount(report.renewals.thisMonth)} />
            <Figure label="Last 30 days" value={formatCount(report.renewals.last30Days)} />
          </div>
        </DashboardCard>
        <DashboardCard title="Leads">
          <div className="grid grid-cols-3 gap-4">
            <Figure label="Open enquiries" value={formatCount(report.leads.enquiries)} />
            <Figure label="Converted" value={formatCount(report.leads.conversions)} />
            <Figure label="Conversion" value={`${formatCount(report.leads.conversionPercent)}%`} />
          </div>
        </DashboardCard>
        <DashboardCard title="Retention">
          <div className="grid grid-cols-3 gap-4">
            <Figure label="Retained" value={formatCount(report.retention.retained)} />
            <Figure label="Left" value={formatCount(report.retention.left)} />
            <Figure label="Retention" value={`${formatCount(report.retention.retentionPercent)}%`} />
          </div>
        </DashboardCard>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <DashboardCard title="Attendance">
          <Figure label="Today, UTC" value={formatCount(report.attendance.today)} />
          <p className="text-xs text-muted-foreground">Distinct members</p>
          <AttendanceDays days={report.attendance.month} />
        </DashboardCard>
        <DashboardCard title="Classes this month">
          <p className="text-sm text-muted-foreground">Cancelled bookings are omitted. Attended counts bookings marked attended.</p>
          <div className="grid grid-cols-3 gap-4">
            <Figure label="Sessions" value={formatCount(report.classes.sessionCount)} />
            <Figure label="Bookings" value={formatCount(report.classes.bookingCount)} />
            <Figure label="Attended" value={formatCount(report.classes.attendedCount)} />
          </div>
        </DashboardCard>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <DashboardCard title="Trainers">
          {report.trainers.trainers.length === 0 ? <p className="text-sm text-muted-foreground">No trainers.</p> : (
            <ul className="text-sm">
              {report.trainers.trainers.map((trainer) => (
                <li key={trainer.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <span>
                    <span className="font-medium">{trainer.fullName}</span>
                    {trainer.disabled ? <span className="mt-0.5 block text-muted-foreground">Disabled</span> : null}
                  </span>
                  <span className="text-right text-muted-foreground">{formatCount(trainer.assignedMembers)} assigned · {formatCount(trainer.presentDays)} days</span>
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
        <DashboardCard title="Branches">
          <ul className="text-sm">
            {report.branches.branches.map((branch) => (
              <li key={branch.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                <span className="font-medium">{branch.name}</span>
                <span className="text-muted-foreground">{formatCount(branch.members)} members · {formatCount(branch.activeMembers)} active</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 border-t border-border py-3">
              <span className="font-medium">Unassigned</span>
              <span className="text-muted-foreground">{formatCount(report.branches.unassigned.members)} members · {formatCount(report.branches.unassigned.activeMembers)} active</span>
            </li>
          </ul>
        </DashboardCard>
      </div>
      <DashboardCard title="Activity">
        {report.activity.events.length === 0 ? <p className="text-sm text-muted-foreground">No activity.</p> : (
          <ul className="text-sm">
            {report.activity.events.map((event) => (
              <li key={event.id} className="flex items-start justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                <span className="font-medium">{event.action}</span>
                <span className="shrink-0 text-right text-muted-foreground">{event.actorEmail} · {formatDateTime(event.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </DashboardCard>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function PlanBars({ plans }: { plans: GymReports["membership"]["plans"] }) {
  if (plans.length === 0) return <p className="text-sm text-muted-foreground">No staying members.</p>;
  const total = plans.reduce((sum, plan) => sum + plan.count, 0);
  return (
    <ul className="space-y-4">
      {plans.map((plan) => {
        const label = plan.productName ?? "No plan";
        return (
          <li key={label} className="space-y-2">
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="min-w-0 truncate">{label}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{formatCount(plan.count)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${label}: ${plan.count} of ${total}`}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${share(plan.count, total)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function AttendanceDays({ days }: { days: GymReports["attendance"]["month"] }) {
  if (days.length === 0) return <p className="text-sm text-muted-foreground">No days in this month.</p>;
  const peak = Math.max(...days.map((day) => day.present), 0);
  return (
    <ul className="space-y-2">
      {days.map((day) => (
        <li key={day.day} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
          <span className="text-muted-foreground">{formatDay(day.day)}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${formatDay(day.day)}: ${day.present} present`}>
            <span className="block h-full rounded-full bg-primary" style={{ width: `${share(day.present, peak)}%` }} />
          </span>
          <span className="text-right tabular-nums">{formatCount(day.present)}</span>
        </li>
      ))}
    </ul>
  );
}

function share(value: number, peak: number): number {
  if (peak <= 0 || value <= 0) return 0;
  return Math.max(8, Math.round((value / peak) * 100));
}
