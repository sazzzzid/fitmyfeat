"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { EmptyBlock } from "@/components/layout/page-states";
import { ATTENDANCE_INVALID, isUtcDay, isUtcMonth, utcMonth, utcToday } from "@/components/owner/attendance-form";
import { useRefreshAttendance } from "@/components/owner/attendance-desk";
import { isGymFeatureDisabled, isMemberGymBlocked } from "@/components/owner/member-access";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { MemberQueryResult } from "@/components/owner/member-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { memberPath } from "@/constants/routes";
import { checkOutMember, getAttendance, getAttendanceAlerts, getDailyAttendance, getMonthlyAttendance } from "@/lib/api/attendance";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDateTime, formatDay } from "@/lib/format";
import type { AttendanceVisit } from "@/types/attendance";

export function AttendanceReports({
  canManage,
  onCorrect,
}: {
  canManage: boolean;
  onCorrect: (visitId: string) => void;
}) {
  const [memberId, setMemberId] = useState("");
  const [historyDay, setHistoryDay] = useState("");
  const [applied, setApplied] = useState({ memberId: "", day: "" });
  const [filterError, setFilterError] = useState<string | null>(null);
  const [day, setDay] = useState(utcToday);
  const [month, setMonth] = useState(utcMonth);
  const history = useQuery({
    queryKey: queryKeys.attendanceHistory(applied.memberId, applied.day),
    queryFn: () => getAttendance({
      memberId: applied.memberId || undefined,
      day: applied.day || undefined,
    }),
   
  });
  const daily = useQuery({
    queryKey: queryKeys.attendanceDaily(day),
    queryFn: () => getDailyAttendance(day),
    enabled: isUtcDay(day),
   
  });
  const monthly = useQuery({
    queryKey: queryKeys.attendanceMonthly(month),
    queryFn: () => getMonthlyAttendance(month),
    enabled: isUtcMonth(month),
   
  });

  if ([history.error, daily.error, monthly.error].some(isMemberGymBlocked)) {
    return <MemberGymBlocked />;
  }
  if ([history.error, daily.error, monthly.error].some(isGymFeatureDisabled)) {
    return <EmptyBlock title="This gym screen is turned off." />;
  }

  return (
    <div className="space-y-6">
      <DashboardCard title="History">
        <form
          className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            if (historyDay && !isUtcDay(historyDay)) {
              setFilterError(ATTENDANCE_INVALID);
              return;
            }
            setFilterError(null);
            setApplied({ memberId: memberId.trim(), day: historyDay });
          }}
        >
          <Field label="Member">
            <Input value={memberId} onChange={(event) => setMemberId(event.target.value)} autoComplete="off" />
          </Field>
          <Field label="Day">
            <Input type="date" value={historyDay} onChange={(event) => setHistoryDay(event.target.value)} />
          </Field>
          <Button type="submit" variant="outline">Show</Button>
        </form>
        {filterError ? <p className="text-sm text-destructive" role="alert">{filterError}</p> : null}
        <MemberQueryResult isLoading={history.isLoading} isError={history.isError} error={history.error} onRetry={() => void history.refetch()}>
          <VisitList visits={history.data?.visits ?? []} canManage={canManage} onCorrect={onCorrect} empty="No visits." />
        </MemberQueryResult>
      </DashboardCard>

      <div className="grid items-start gap-6 lg:grid-cols-2">
      <DashboardCard title="Daily report">
        <div className="max-w-xs">
          <Field label="Day">
            <Input type="date" value={day} onChange={(event) => setDay(event.target.value)} />
          </Field>
        </div>
        {isUtcDay(day) ? null : <p className="text-sm text-destructive" role="alert">{ATTENDANCE_INVALID}</p>}
        <MemberQueryResult isLoading={daily.isLoading} isError={daily.isError} error={daily.error} onRetry={() => void daily.refetch()}>
          {daily.data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Figure label="Present" value={formatCount(daily.data.present)} />
                <Figure label="Still in" value={formatCount(daily.data.stillIn)} />
              </div>
              <VisitList visits={daily.data.visits} canManage={canManage} onCorrect={onCorrect} empty="No visits this day." />
            </div>
          ) : null}
        </MemberQueryResult>
      </DashboardCard>

      <DashboardCard title="Monthly report">
        <div className="max-w-xs">
          <Field label="Month">
            <Input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
          </Field>
        </div>
        {isUtcMonth(month) ? null : <p className="text-sm text-destructive" role="alert">{ATTENDANCE_INVALID}</p>}
        <MemberQueryResult isLoading={monthly.isLoading} isError={monthly.isError} error={monthly.error} onRetry={() => void monthly.refetch()}>
          {monthly.data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Figure label="Visits" value={formatCount(monthly.data.visitCount)} />
                <Figure label="Members" value={formatCount(monthly.data.presentMembers)} />
              </div>
              {monthly.data.days.length === 0 ? (
                <p className="text-sm text-muted-foreground">No visits this month.</p>
              ) : (
                <ul className="text-sm">
                  {monthly.data.days.map((row) => (
                    <li key={row.day} className="flex items-center justify-between gap-3 border-t border-border py-2 first:border-t-0">
                      <span>{formatDay(row.day)}</span>
                      <span className="tabular-nums">{formatCount(row.present)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </MemberQueryResult>
      </DashboardCard>
      </div>

      <Alerts canManage={canManage} />
    </div>
  );
}

function VisitList({
  visits,
  canManage,
  onCorrect,
  empty,
}: {
  visits: AttendanceVisit[];
  canManage: boolean;
  onCorrect: (visitId: string) => void;
  empty: string;
}) {
  if (visits.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="text-sm">
      {visits.map((visit) => (
        <li key={visit.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href={memberPath(visit.memberId)} className="font-medium underline-offset-4 hover:underline">
              {visit.fullName}
            </Link>
            <span className="text-muted-foreground">{visit.source === "qr" ? "QR" : "Manual"}</span>
          </div>
          <p className="text-muted-foreground">
            In {formatDateTime(visit.checkedInAt)}
            {visit.checkedOutAt ? ` · Out ${formatDateTime(visit.checkedOutAt)}` : " · Still in"}
            {visit.correctedAt ? ` · Corrected ${formatDateTime(visit.correctedAt)}` : ""}
          </p>
          {visit.note ? <p>{visit.note}</p> : null}
          {canManage ? (
            <Button type="button" variant="outline" size="sm" onClick={() => onCorrect(visit.id)}>
              Correct
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Alerts({ canManage }: { canManage: boolean }) {
  const refresh = useRefreshAttendance();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alerts = useQuery({
    queryKey: queryKeys.attendanceAlerts,
    queryFn: getAttendanceAlerts,
   
  });

  if (isMemberGymBlocked(alerts.error)) {
    return <MemberGymBlocked />;
  }
  if (isGymFeatureDisabled(alerts.error)) {
    return <EmptyBlock title="This gym screen is turned off." />;
  }

  async function checkOut(memberId: string) {
    setPendingId(memberId);
    setError(null);
    try {
      await checkOutMember(memberId);
      refresh();
      toast.add({ title: "Checked out", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Absent">
        <MemberQueryResult isLoading={alerts.isLoading} isError={alerts.isError} error={alerts.error} onRetry={() => void alerts.refetch()}>
          {(alerts.data?.absent.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No members have been absent for 7 days.</p>
          ) : (
            <ul className="text-sm">
              {alerts.data?.absent.map((member) => (
                <li key={member.memberId} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                  <Link href={memberPath(member.memberId)} className="font-medium underline-offset-4 hover:underline">
                    {member.fullName}
                  </Link>
                  <p className="text-muted-foreground">
                    {member.lastVisitAt ? `Last visit ${formatDateTime(member.lastVisitAt)}` : "Never visited"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </MemberQueryResult>
      </DashboardCard>
      <DashboardCard title="Open overnight">
        <MemberQueryResult isLoading={alerts.isLoading} isError={alerts.isError} error={alerts.error} onRetry={() => void alerts.refetch()}>
          {(alerts.data?.openOvernight.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No one is still checked in from before today.</p>
          ) : (
            <ul className="text-sm">
              {alerts.data?.openOvernight.map((visit) => (
                <li key={visit.visitId} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <Link href={memberPath(visit.memberId)} className="font-medium underline-offset-4 hover:underline">
                    {visit.fullName}
                  </Link>
                  <p className="text-muted-foreground">In {formatDateTime(visit.checkedInAt)}</p>
                  {canManage ? (
                    <Button type="button" variant="outline" size="sm" disabled={pendingId === visit.memberId} onClick={() => void checkOut(visit.memberId)}>
                      Check out
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </MemberQueryResult>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      </DashboardCard>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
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
