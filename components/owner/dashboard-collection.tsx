"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { QueryResult } from "@/components/layout/page-states";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { percentChange } from "@/components/owner/dashboard-summary";
import { ROUTES } from "@/constants/routes";
import { getGymReport } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { currentLocalMonthRange, previousPeriodRange } from "@/lib/finance-range";
import { formatPaise } from "@/lib/format";

/** One number and a link. Charts, payment methods, and tables stay on the Finance page. */
export function CollectionSnapshot() {
  const now = new Date();
  const thisMonth = currentLocalMonthRange(now);
  const lastMonth = previousPeriodRange(now);
  const current = useQuery({
    queryKey: queryKeys.gymReport(thisMonth.from, thisMonth.to),
    queryFn: () => getGymReport(thisMonth.from, thisMonth.to),
  });
  const previous = useQuery({
    queryKey: queryKeys.gymReport(lastMonth.from, lastMonth.to),
    queryFn: () => getGymReport(lastMonth.from, lastMonth.to),
  });
  const change = current.data && previous.data ? percentChange(current.data.incomePaise, previous.data.incomePaise) : null;

  return (
    <DashboardCard
      title="This month's collection"
      className="max-w-md"
      action={
        <Link href={ROUTES.ownerFinance} className="text-sm underline-offset-4 hover:underline">
          View Finance →
        </Link>
      }
    >
      <QueryResult
        isLoading={current.isLoading || previous.isLoading}
        isError={current.isError || previous.isError}
        error={current.error ?? previous.error}
        onRetry={() => {
          void current.refetch();
          void previous.refetch();
        }}
      >
        {current.data ? (
          <div className="space-y-1">
            <p className="text-2xl font-semibold tabular-nums">{formatPaise(current.data.incomePaise)}</p>
            {change === null ? (
              <p className="text-xs text-muted-foreground">Nothing collected in the same days last month to compare.</p>
            ) : (
              <p
                className={`flex items-center gap-1 text-xs ${change >= 0 ? "text-success" : "text-destructive"}`}
              >
                {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {Math.abs(change)}% {change >= 0 ? "up" : "down"} vs the same days last month
              </p>
            )}
          </div>
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}
