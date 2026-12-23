"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ATTENDANCE_INVALID, correctionRequest } from "@/features/attendance/components/attendance-form";
import { AttendanceQrImage } from "@/features/attendance/components/attendance-qr";
import type { MemberCapabilities } from "@/lib/session/member-capabilities";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  checkInMember,
  checkInQr,
  checkOutMember,
  correctAttendance,
} from "@/features/attendance/api/attendance.fetchers";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeyRoots } from "@/lib/api/query-key-roots";
import { attendanceKeys } from "@/features/attendance/api/attendance.keys";
import { useAttendanceCode } from "@/features/attendance/api/attendance.hooks";

export function useRefreshAttendance(): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: attendanceKeys.attendance });
    void client.invalidateQueries({ queryKey: queryKeyRoots.gymOverview });
  };
}

export function AttendanceDesk({
  capabilities,
  visitId,
  onVisitId,
}: {
  capabilities: MemberCapabilities;
  visitId: string;
  onVisitId: (id: string) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {capabilities.create ? <ManualCheckIn /> : null}
      {capabilities.create ? <QrCheckIn /> : null}
      {capabilities.view ? <CodeLookup /> : null}
      {capabilities.manage ? <CheckOut /> : null}
      {capabilities.manage ? <Correction visitId={visitId} onVisitId={onVisitId} /> : null}
    </div>
  );
}

function ManualCheckIn() {
  const refresh = useRefreshAttendance();
  const [memberId, setMemberId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const id = memberId.trim();
    if (!id) {
      setError(ATTENDANCE_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const visit = await checkInMember(id);
      refresh();
      toast.add({ title: `${visit.fullName} checked in`, type: "success" });
      setMemberId("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Check in">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Member">
          <Input value={memberId} onChange={(event) => setMemberId(event.target.value)} autoComplete="off" />
        </Field>
        {error ? <FormError message={error} /> : null}
        <Button type="submit" disabled={pending}>Check in</Button>
      </form>
    </DashboardCard>
  );
}

function QrCheckIn() {
  const refresh = useRefreshAttendance();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const value = code.trim();
    if (!value) {
      setError(ATTENDANCE_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const visit = await checkInQr(value);
      refresh();
      toast.add({ title: `${visit.fullName} checked in`, type: "success" });
      setCode("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="QR check-in">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Code">
          <Input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" spellCheck={false} />
        </Field>
        {error ? <FormError message={error} /> : null}
        <Button type="submit" disabled={pending}>Check in with code</Button>
      </form>
    </DashboardCard>
  );
}

function CodeLookup() {
  const [memberId, setMemberId] = useState("");
  const [requested, setRequested] = useState("");
  const code = useAttendanceCode(requested, requested.length > 0);

  return (
    <DashboardCard title="Attendance code">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setRequested(memberId.trim());
        }}
      >
        <Field label="Member">
          <Input value={memberId} onChange={(event) => setMemberId(event.target.value)} autoComplete="off" />
        </Field>
        <Button type="submit" variant="outline" disabled={memberId.trim().length === 0}>Show code</Button>
      </form>
      {code.isError ? <FormError message={getErrorMessage(code.error)} /> : null}
      {code.data ? (
        <div className="space-y-2">
          <AttendanceQrImage code={code.data.code} />
          <p className="break-all font-mono text-xs text-muted-foreground">{code.data.code}</p>
        </div>
      ) : null}
    </DashboardCard>
  );
}

function CheckOut() {
  const refresh = useRefreshAttendance();
  const [memberId, setMemberId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const id = memberId.trim();
    if (!id) {
      setError(ATTENDANCE_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const visit = await checkOutMember(id);
      refresh();
      toast.add({ title: `${visit.fullName} checked out`, type: "success" });
      setMemberId("");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Check out">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Member">
          <Input value={memberId} onChange={(event) => setMemberId(event.target.value)} autoComplete="off" />
        </Field>
        {error ? <FormError message={error} /> : null}
        <Button type="submit" disabled={pending}>Check out</Button>
      </form>
    </DashboardCard>
  );
}

function Correction({ visitId, onVisitId }: { visitId: string; onVisitId: (id: string) => void }) {
  const refresh = useRefreshAttendance();
  const [checkedIn, setCheckedIn] = useState("");
  const [checkedOut, setCheckedOut] = useState("");
  const [clearCheckedOut, setClearCheckedOut] = useState(false);
  const [note, setNote] = useState("");
  const [clearNote, setClearNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const id = visitId.trim();
    const body = correctionRequest({ checkedIn, checkedOut, clearCheckedOut, note, clearNote });
    if (!id || "error" in body) {
      setError(ATTENDANCE_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await correctAttendance(id, body);
      refresh();
      toast.add({ title: "Visit corrected", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Correction">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Visit">
          <Input value={visitId} onChange={(event) => onVisitId(event.target.value)} autoComplete="off" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Check-in time">
            <Input type="datetime-local" value={checkedIn} onChange={(event) => setCheckedIn(event.target.value)} />
          </Field>
          <Field label="Check-out time">
            <Input type="datetime-local" value={checkedOut} onChange={(event) => setCheckedOut(event.target.value)} disabled={clearCheckedOut} />
          </Field>
        </div>
        <Toggle label="Clear check-out" checked={clearCheckedOut} onChange={setClearCheckedOut} />
        <Field label="Note">
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} disabled={clearNote} maxLength={200} />
        </Field>
        <Toggle label="Clear note" checked={clearNote} onChange={setClearNote} />
        {error ? <FormError message={error} /> : null}
        <Button type="submit" disabled={pending}>Save correction</Button>
      </form>
    </DashboardCard>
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

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <Label className="flex items-center gap-2 font-normal">
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {label}
    </Label>
  );
}

function FormError({ message }: { message: string }) {
  return <p className="text-sm text-destructive" role="alert">{message}</p>;
}
