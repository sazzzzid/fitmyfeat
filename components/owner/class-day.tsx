"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { BOOKING_LABEL, CLASS_INVALID } from "@/components/owner/class-form";
import { isUtcDay, utcToday } from "@/components/owner/attendance-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { memberPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import {
  approveClassBooking,
  cancelClassBooking,
  createClassBooking,
  getClassBookings,
  getClassSessions,
  markClassBooking,
} from "@/lib/api/classes";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime, formatDay } from "@/lib/format";
import type { BookingStatus, ClassBooking } from "@/types/gym-class";

export function ClassDay({ canCreate, canManage }: { canCreate: boolean; canManage: boolean }) {
  const [day, setDay] = useState(utcToday);
  const [sessionId, setSessionId] = useState("");
  const valid = isUtcDay(day);
  const sessions = useQuery({
    queryKey: queryKeys.classSessions(day),
    queryFn: () => getClassSessions(day),
    enabled: valid,
    retry: false,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Day schedule">
        <div className="max-w-xs space-y-2">
          <Label>Day</Label>
          <Input type="date" value={day} onChange={(event) => { setDay(event.target.value); setSessionId(""); }} />
        </div>
        {valid ? null : <p className="text-sm text-destructive" role="alert">{CLASS_INVALID}</p>}
        <QueryResult isLoading={sessions.isLoading} isError={sessions.isError} error={sessions.error} onRetry={() => void sessions.refetch()}>
          {(sessions.data?.sessions.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No sessions on {valid ? formatDay(day) : "this day"}.</p>
          ) : (
            <ul className="space-y-2">
              {sessions.data?.sessions.map((session) => (
                <li key={session.id}>
                  <button type="button" className="text-left text-sm" onClick={() => setSessionId(session.id)}>
                    <span className="font-medium">{session.className}</span>
                    <span className="text-muted-foreground">
                      {" "}· {session.starts}–{session.ends} · {session.approved}/{session.capacity} seated · {session.waiting} waiting
                      {session.trainer ? ` · ${session.trainer.fullName}` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryResult>
      </DashboardCard>
      {sessionId ? <Bookings sessionId={sessionId} day={day} canCreate={canCreate} canManage={canManage} /> : null}
    </div>
  );
}

function Bookings({
  sessionId,
  day,
  canCreate,
  canManage,
}: {
  sessionId: string;
  day: string;
  canCreate: boolean;
  canManage: boolean;
}) {
  const client = useQueryClient();
  const bookings = useQuery({
    queryKey: queryKeys.classBookings(sessionId),
    queryFn: () => getClassBookings(sessionId),
    retry: false,
  });
  const [memberId, setMemberId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function refresh() {
    void client.invalidateQueries({ queryKey: queryKeys.classBookings(sessionId) });
    void client.invalidateQueries({ queryKey: queryKeys.classSessions(day) });
  }

  async function book(event: React.FormEvent) {
    event.preventDefault();
    if (memberId.trim().length === 0) {
      setError(CLASS_INVALID);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await createClassBooking(sessionId, memberId.trim());
      refresh();
      setMemberId("");
      toast.add({ title: `${saved.fullName} booked`, type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Bookings">
      <QueryResult isLoading={bookings.isLoading} isError={bookings.isError} error={bookings.error} onRetry={() => void bookings.refetch()}>
        {(bookings.data?.bookings.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No bookings.</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {bookings.data?.bookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} canManage={canManage} onDone={refresh} />
            ))}
          </ul>
        )}
      </QueryResult>
      {canCreate ? (
        <form className="space-y-3" onSubmit={(event) => void book(event)}>
          <div className="space-y-2">
            <Label>Member</Label>
            <Input value={memberId} onChange={(event) => setMemberId(event.target.value)} />
          </div>
          <Button type="submit" disabled={pending}>Book member</Button>
        </form>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </DashboardCard>
  );
}

function BookingRow({ booking, canManage, onDone }: { booking: ClassBooking; canManage: boolean; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <li className="space-y-1">
      <p>
        <Link href={memberPath(booking.memberId)} className="font-medium underline-offset-4 hover:underline">{booking.fullName}</Link>
        {" "}· {BOOKING_LABEL[booking.status]} · {formatDateTime(booking.createdAt)}
      </p>
      {canManage ? <BookingActions status={booking.status} pending={pending} onRun={(action) => void run(action)} bookingId={booking.id} /> : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </li>
  );
}

function BookingActions({
  status,
  pending,
  bookingId,
  onRun,
}: {
  status: BookingStatus;
  pending: boolean;
  bookingId: string;
  onRun: (action: () => Promise<unknown>) => void;
}) {
  const canApprove = status === "requested" || status === "waiting";
  const canCancel = status === "requested" || status === "waiting" || status === "approved";
  const canMark = status === "approved" || status === "attended" || status === "missed";
  return (
    <div className="flex flex-wrap gap-2">
      {canApprove ? <Button type="button" size="sm" disabled={pending} onClick={() => onRun(() => approveClassBooking(bookingId))}>Approve</Button> : null}
      {canCancel ? <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => onRun(() => cancelClassBooking(bookingId))}>Cancel</Button> : null}
      {canMark ? <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => onRun(() => markClassBooking(bookingId, "attended"))}>Attended</Button> : null}
      {canMark ? <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => onRun(() => markClassBooking(bookingId, "missed"))}>Missed</Button> : null}
    </div>
  );
}
