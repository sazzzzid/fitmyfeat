"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FinancePanel } from "@/components/admin/finance-panel";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPlatformReport } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { financeRangeError, type FinanceRange } from "@/lib/finance-range";
import { formatCount, formatPaise } from "@/lib/format";
import type { PlatformReport } from "@/types/finance";

function Line({ label, detail, value }: { label: string; detail?: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-2">
      <dt className="text-sm text-muted-foreground">
        {label}
        {detail ? <span className="ml-2 text-xs">{detail}</span> : null}
      </dt>
      <dd className="text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function ReportSummary({ report }: { report: PlatformReport }) {
  const failed =
    report.failedCount === 1 ? "1 failed charge" : `${formatCount(report.failedCount)} failed charges`;
  return (
    <dl className="max-w-md">
      <Line label="Revenue" value={formatPaise(report.revenuePaise)} />
      <Line label="Refunded" value={formatPaise(report.refundedPaise)} />
      <Line label="Commission" value={formatPaise(report.commissionPaise)} />
      <Line label="Failed payments" detail={failed} value={formatPaise(report.failedPaise)} />
      <div className="mt-2 flex items-baseline justify-between gap-6 border-t border-border pt-3">
        <dt className="text-sm font-semibold">Net revenue</dt>
        <dd className="text-xl font-semibold tabular-nums text-primary-strong">{formatPaise(report.netPaise)}</dd>
      </div>
    </dl>
  );
}

export function PlatformReportSection({ initialRange }: { initialRange: FinanceRange }) {
  const [draft, setDraft] = useState<FinanceRange>(initialRange);
  const [range, setRange] = useState<FinanceRange>(initialRange);
  const [error, setError] = useState<string | null>(null);
  const report = useQuery({
    queryKey: queryKeys.platformReport(range.from, range.to),
    queryFn: () => getPlatformReport(range.from, range.to),
  });

  function onGenerate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = financeRangeError(draft.from, draft.to);
    setError(next);
    if (!next) {
      setRange(draft);
    }
  }

  return (
    <FinancePanel
      title="Reports"
      description="Review revenue, refunds, commissions, and failed payments for a selected period."
    >
      <form onSubmit={onGenerate} noValidate className="space-y-2 border-b border-border bg-muted/30 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="platform-report-from" className="text-xs text-muted-foreground">
              From
            </Label>
            <Input
              id="platform-report-from"
              type="date"
              autoComplete="off"
              className="h-9 sm:w-44"
              value={draft.from}
              onChange={(event) => setDraft({ from: event.target.value, to: draft.to })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="platform-report-to" className="text-xs text-muted-foreground">
              To
            </Label>
            <Input
              id="platform-report-to"
              type="date"
              autoComplete="off"
              className="h-9 sm:w-44"
              value={draft.to}
              onChange={(event) => setDraft({ from: draft.from, to: event.target.value })}
            />
          </div>
          <Button type="submit" className="h-9 px-4">
            Generate report
          </Button>
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">{error}</p>
        ) : null}
      </form>
      <div className="px-5 py-4">
        <QueryResult
          isLoading={report.isLoading}
          isError={report.isError}
          error={report.error}
          onRetry={() => void report.refetch()}
        >
          {report.data ? <ReportSummary report={report.data} /> : null}
        </QueryResult>
      </div>
    </FinancePanel>
  );
}
