"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { classRange, CLASS_INVALID, defaultReportRange } from "@/components/owner/class-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getClassReport } from "@/lib/api/classes";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDay } from "@/lib/format";

export function ClassReportCard() {
  const initial = defaultReportRange();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const range = classRange(from, to);
  const valid = !("error" in range);
  const report = useQuery({
    queryKey: queryKeys.classReport(from, to),
    queryFn: () => getClassReport(from, to),
    enabled: valid,
    retry: false,
  });

  return (
    <DashboardCard title="Report">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>From</Label>
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>To</Label>
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </div>
      </div>
      {valid ? null : <p className="text-sm text-destructive" role="alert">{CLASS_INVALID}</p>}
      <QueryResult isLoading={report.isLoading} isError={report.isError} error={report.error} onRetry={() => void report.refetch()}>
        {report.data ? (
          <div className="space-y-3 text-sm">
            <p>
              {formatDay(report.data.from)} – {formatDay(report.data.to)} · {formatCount(report.data.sessionCount)} sessions · {formatCount(report.data.bookingCount)} bookings · {formatCount(report.data.attendedCount)} attended
            </p>
            {report.data.classes.length === 0 ? (
              <p className="text-muted-foreground">No sessions in this range.</p>
            ) : (
              <ul className="space-y-1">
                {report.data.classes.map((row) => (
                  <li key={row.classId} className="flex justify-between gap-3">
                    <span>{row.name}</span>
                    <span className="text-muted-foreground">{formatCount(row.sessions)} sessions · {formatCount(row.bookings)} bookings · {formatCount(row.attended)} attended</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}
