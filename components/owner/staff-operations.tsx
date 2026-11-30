"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { STAFF_INVALID, todayUtc } from "@/components/owner/staff-management-form";
import { isUtcDay } from "@/components/owner/attendance-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { assignTrainer, clearTrainer, getStaffAttendance, getTrainers } from "@/lib/api/staff";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDay } from "@/lib/format";

export function StaffDayAttendance() {
  const [day, setDay] = useState(todayUtc);
  const valid = isUtcDay(day);
  const report = useQuery({
    queryKey: queryKeys.staffAttendanceDay(day),
    queryFn: () => getStaffAttendance(day),
    enabled: valid,
    retry: false,
  });

  return (
    <DashboardCard title="Attendance for a day">
      <Label className="block max-w-xs space-y-1.5">
        <span>Day</span>
        <Input type="date" value={day} onChange={(event) => setDay(event.target.value)} />
      </Label>
      {valid ? null : <p className="text-sm text-destructive" role="alert">{STAFF_INVALID}</p>}
      <QueryResult isLoading={report.isLoading} isError={report.isError} error={report.error} onRetry={() => void report.refetch()}>
        {report.data ? (
          report.data.attendance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff attendance on {formatDay(report.data.day)}.</p>
          ) : (
            <ul className="space-y-1">
              {report.data.attendance.map((row) => (
                <li key={row.staffId} className="flex justify-between gap-3 text-sm">
                  <span>{row.fullName}</span>
                  <span>{row.status === "present" ? "Present" : "Absent"}</span>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}

export function TrainerAssignment() {
  const client = useQueryClient();
  const trainers = useQuery({ queryKey: queryKeys.staffTrainers, queryFn: getTrainers, retry: false });
  const [memberId, setMemberId] = useState("");
  const [staffId, setStaffId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function assign(event: React.FormEvent) {
    event.preventDefault();
    if (!memberId.trim() || !staffId) {
      setError(STAFF_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await assignTrainer(memberId.trim(), staffId);
      void client.invalidateQueries({ queryKey: queryKeys.staffProfile(staffId) });
      toast.add({ title: `${saved.fullName} assigned`, type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (!memberId.trim()) {
      setError(STAFF_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await clearTrainer(memberId.trim());
      void client.invalidateQueries({ queryKey: queryKeys.staff });
      toast.add({ title: "Trainer removed", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  const choices = trainers.data?.staff.filter((person) => person.title === "trainer") ?? [];

  return (
    <DashboardCard title="Trainer assignment">
      <p className="text-sm text-muted-foreground">A member has one trainer. Choosing another replaces that assignment.</p>
      <form className="space-y-3" onSubmit={(event) => void assign(event)}>
        <Label className="block space-y-1.5">
          <span>Member</span>
          <Input value={memberId} onChange={(event) => setMemberId(event.target.value)} autoComplete="off" />
        </Label>
        <Label className="block space-y-1.5">
          <span>Trainer</span>
          <select
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            value={staffId}
            onChange={(event) => setStaffId(event.target.value)}
          >
            <option value="">Choose a trainer</option>
            {choices.map((person) => (
              <option key={person.id} value={person.id} disabled={person.disabled}>
                {person.fullName}{person.disabled ? " (disabled)" : ""}
              </option>
            ))}
          </select>
        </Label>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>Assign</Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => void remove()}>Remove assignment</Button>
        </div>
      </form>
    </DashboardCard>
  );
}
