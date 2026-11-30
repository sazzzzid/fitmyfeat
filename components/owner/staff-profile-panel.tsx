"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  emptyShiftWeek,
  leaveBody,
  profilePatch,
  STAFF_INVALID,
  shiftsBody,
  staffAttendanceBody,
  todayUtc,
  weekdayLabel,
  type ShiftDraft,
} from "@/components/owner/staff-management-form";
import { staffTitleLabel } from "@/components/owner/staff-form-schema";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { memberPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import {
  approveStaffLeave,
  getStaffProfile,
  markStaffAttendance,
  rejectStaffLeave,
  replaceStaffShifts,
  requestStaffLeave,
  updateStaffProfile,
} from "@/lib/api/staff";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime, formatDay } from "@/lib/format";
import type { StaffProfile } from "@/types/staff";

export function StaffProfilePanel({ staffId }: { staffId: string }) {
  const profile = useQuery({
    queryKey: queryKeys.staffProfile(staffId),
    queryFn: () => getStaffProfile(staffId),
    retry: false,
  });

  return (
    <QueryResult isLoading={profile.isLoading} isError={profile.isError} error={profile.error} onRetry={() => void profile.refetch()}>
      {profile.data ? <ProfileBody profile={profile.data} /> : null}
    </QueryResult>
  );
}

function ProfileBody({ profile }: { profile: StaffProfile }) {
  return (
    <div className="space-y-6">
      <DashboardCard title={profile.fullName}>
        <p className="text-sm text-muted-foreground">
          {staffTitleLabel(profile.title)} · {profile.template} · {profile.email}
          {profile.disabled ? " · Disabled" : ""}
        </p>
        <p className="text-sm text-muted-foreground">View, create, and manage come from the flags, not the title.</p>
      </DashboardCard>
      <ProfileForm profile={profile} />
      <ShiftForm key={profile.shifts.map((shift) => `${shift.weekday}${shift.starts}${shift.ends}`).join("|")} profile={profile} />
      <AttendanceMark staffId={profile.id} />
      <RecentAttendance profile={profile} />
      <LeavePanel profile={profile} />
      {profile.title === "trainer" ? <AssignedMembers profile={profile} /> : null}
    </div>
  );
}

function ProfileForm({ profile }: { profile: StaffProfile }) {
  const refresh = useRefreshStaff();
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = profilePatch(profile, { phone, bio });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await updateStaffProfile(profile.id, body);
      refresh(profile.id);
      toast.add({ title: "Profile saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Profile">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Label className="block space-y-1.5">
          <span>Phone</span>
          <Input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={40} />
        </Label>
        <Label className="block space-y-1.5">
          <span>Bio</span>
          <Textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} />
        </Label>
        <p className="text-xs text-muted-foreground">Clear a field and save to remove it.</p>
        {error ? <FormError message={error} /> : null}
        <Button type="submit" disabled={pending}>Save profile</Button>
      </form>
    </DashboardCard>
  );
}

function ShiftForm({ profile }: { profile: StaffProfile }) {
  const refresh = useRefreshStaff();
  const [rows, setRows] = useState<ShiftDraft[]>(() => emptyShiftWeek(profile.shifts));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = shiftsBody(rows);
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await replaceStaffShifts(profile.id, body.shifts);
      refresh(profile.id);
      toast.add({ title: "Shifts saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Shifts">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        {rows.map((row) => (
          <div key={row.weekday} className="flex flex-wrap items-center gap-3">
            <Label className="flex min-w-28 items-center gap-2 font-normal">
              <Checkbox
                checked={row.enabled}
                onCheckedChange={(checked) => setRows((current) => current.map((item) => item.weekday === row.weekday ? { ...item, enabled: checked === true } : item))}
              />
              {weekdayLabel(row.weekday)}
            </Label>
            <Input
              type="time"
              className="w-32"
              value={row.starts}
              disabled={!row.enabled}
              onChange={(event) => setRows((current) => current.map((item) => item.weekday === row.weekday ? { ...item, starts: event.target.value } : item))}
            />
            <Input
              type="time"
              className="w-32"
              value={row.ends}
              disabled={!row.enabled}
              onChange={(event) => setRows((current) => current.map((item) => item.weekday === row.weekday ? { ...item, ends: event.target.value } : item))}
            />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Saving replaces the whole week. Leave every day off to clear it.</p>
        {error ? <FormError message={error} /> : null}
        <Button type="submit" disabled={pending}>Save shifts</Button>
      </form>
    </DashboardCard>
  );
}

function AttendanceMark({ staffId }: { staffId: string }) {
  const refresh = useRefreshStaff();
  const [day, setDay] = useState(todayUtc);
  const [status, setStatus] = useState<"present" | "absent">("present");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = staffAttendanceBody({ day, status });
    if ("error" in body) {
      setError(STAFF_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await markStaffAttendance(staffId, body);
      refresh(staffId, body.day);
      toast.add({ title: "Attendance saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Staff attendance">
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => void submit(event)}>
        <Label className="block space-y-1.5">
          <span>Day</span>
          <Input type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </Label>
        <Label className="block space-y-1.5">
          <span>Status</span>
          <select
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value === "absent" ? "absent" : "present")}
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </select>
        </Label>
        <Button type="submit" disabled={pending}>Save</Button>
      </form>
      <p className="text-xs text-muted-foreground">This is the employee record. It does not check a member in.</p>
      {error ? <FormError message={error} /> : null}
    </DashboardCard>
  );
}

function RecentAttendance({ profile }: { profile: StaffProfile }) {
  return (
    <DashboardCard title="Recent attendance">
      {profile.attendance.length === 0 ? (
        <p className="text-sm text-muted-foreground">No attendance recorded.</p>
      ) : (
        <ul className="space-y-1">
          {profile.attendance.map((row) => (
            <li key={row.day} className="flex justify-between gap-3 text-sm">
              <span>{formatDay(row.day)}</span>
              <span>{row.status === "present" ? "Present" : "Absent"}</span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function LeavePanel({ profile }: { profile: StaffProfile }) {
  const refresh = useRefreshStaff();
  const [startsOn, setStartsOn] = useState(todayUtc);
  const [endsOn, setEndsOn] = useState(todayUtc);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = leaveBody({ startsOn, endsOn, reason });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending("create");
    setError(null);
    try {
      await requestStaffLeave(profile.id, body);
      refresh(profile.id);
      setReason("");
      toast.add({ title: "Leave requested", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(null);
    }
  }

  async function decide(id: string, approve: boolean) {
    setPending(id);
    setError(null);
    try {
      await (approve ? approveStaffLeave(id) : rejectStaffLeave(id));
      refresh(profile.id);
      toast.add({ title: approve ? "Leave approved" : "Leave rejected", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(null);
    }
  }

  return (
    <DashboardCard title="Leave">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <div className="flex flex-wrap gap-3">
          <Label className="block space-y-1.5">
            <span>Starts</span>
            <Input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} />
          </Label>
          <Label className="block space-y-1.5">
            <span>Ends</span>
            <Input type="date" value={endsOn} onChange={(event) => setEndsOn(event.target.value)} />
          </Label>
        </div>
        <Label className="block space-y-1.5">
          <span>Reason</span>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={200} />
        </Label>
        <Button type="submit" disabled={pending !== null}>Request leave</Button>
      </form>
      {profile.leave.length === 0 ? (
        <p className="text-sm text-muted-foreground">No leave requests.</p>
      ) : (
        <ul className="space-y-3">
          {profile.leave.map((leave) => (
            <li key={leave.id} className="space-y-1 text-sm">
              <p>
                {formatDay(leave.startsOn)} – {formatDay(leave.endsOn)} · {leaveStatus(leave.status)}
                {leave.decidedAt ? ` · ${formatDateTime(leave.decidedAt)}` : ""}
              </p>
              <p className="text-muted-foreground">{leave.reason}</p>
              {leave.status === "requested" ? (
                <div className="flex gap-2">
                  <Button type="button" size="sm" disabled={pending !== null} onClick={() => void decide(leave.id, true)}>Approve</Button>
                  <Button type="button" size="sm" variant="outline" disabled={pending !== null} onClick={() => void decide(leave.id, false)}>Reject</Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {error ? <FormError message={error} /> : null}
    </DashboardCard>
  );
}

function AssignedMembers({ profile }: { profile: StaffProfile }) {
  return (
    <DashboardCard title="Assigned members">
      {profile.members.length === 0 ? (
        <p className="text-sm text-muted-foreground">No members assigned.</p>
      ) : (
        <ul className="space-y-1">
          {profile.members.map((member) => (
            <li key={member.id}>
              <Link href={memberPath(member.id)} className="text-sm font-medium underline-offset-4 hover:underline">
                {member.fullName}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function leaveStatus(status: string): string {
  if (status === "requested") {
    return "Requested";
  }
  if (status === "approved") {
    return "Approved";
  }
  if (status === "rejected") {
    return "Rejected";
  }
  return status;
}

function useRefreshStaff(): (staffId: string, day?: string) => void {
  const client = useQueryClient();
  return (staffId, day) => {
    void client.invalidateQueries({ queryKey: queryKeys.staff });
    void client.invalidateQueries({ queryKey: queryKeys.staffProfile(staffId) });
    if (day) {
      void client.invalidateQueries({ queryKey: queryKeys.staffAttendanceDay(day) });
    }
  };
}

function FormError({ message }: { message: string }) {
  return <p className="text-sm text-destructive" role="alert">{message}</p>;
}
