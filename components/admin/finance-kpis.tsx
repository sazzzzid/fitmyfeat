"use client";

import { useQuery } from "@tanstack/react-query";
import { IndianRupee, Percent, TrendingUp, Undo2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/client";
import { getPlatformReport } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { financeRangeError } from "@/lib/finance-range";
import { formatPaise } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PlatformReport } from "@/types/finance";

interface Kpi {
  label: string;
  note: string;
  icon: LucideIcon;
  value: (report: PlatformReport) => number;
  highlight?: boolean;
}

const KPIS: readonly Kpi[] = [
  { label: "Total revenue", note: "Selected period", icon: IndianRupee, value: (report) => report.revenuePaise },
  { label: "Refunded", note: "Selected period", icon: Undo2, value: (report) => report.refundedPaise },
  { label: "Commission", note: "Platform commission", icon: Percent, value: (report) => report.commissionPaise },
  {
    label: "Net revenue",
    note: "Revenue after refunds",
    icon: TrendingUp,
    value: (report) => report.netPaise,
    highlight: true,
  },
];

/** Money for the selected period. Figures come from the platform report for the applied date range. */
export function FinanceKpis({ from, to }: { from: string; to: string }) {
  const valid = financeRangeError(from, to) === null;
  const report = useQuery({
    queryKey: queryKeys.platformReport(from, to),
    queryFn: () => getPlatformReport(from, to),
    enabled: valid,
  });

  return (
    <section aria-label="Financial overview" className="space-y-2">
      <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {KPIS.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={cn("bg-card px-5 py-4", kpi.highlight && "bg-primary/5")}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="mt-2 min-h-9">
                {report.isLoading && valid ? (
                  <Skeleton className="h-8 w-28" />
                ) : (
                  <p
                    className={cn(
                      "text-3xl font-semibold tabular-nums tracking-tight",
                      kpi.highlight && "text-primary-strong",
                    )}
                  >
                    {report.data ? formatPaise(kpi.value(report.data)) : "—"}
                  </p>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{kpi.note}</p>
            </div>
          );
        })}
      </div>
      {report.isError ? (
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground" role="alert">
          <span>{getErrorMessage(report.error)}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void report.refetch()}>
            Try again
          </Button>
        </div>
      ) : null}
    </section>
  );
}
