"use client";

import { useState } from "react";
import {
  ACTIVITY_KINDS,
  ACTIVITY_METHODS,
  ACTIVITY_SORTS,
  activitiesCsv,
  filterActivities,
  inPaidRange,
  parseActivityKind,
  parseActivityMethod,
  parseActivitySort,
  toActivities,
  type ActivityKind,
  type ActivityMethod,
  type ActivitySort,
  type FinanceActivity,
} from "@/components/finance/dashboard-model";
import { FinanceActivityTable } from "@/components/owner/finance-activity-table";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/client";
import { downloadCsv } from "@/lib/csv";
import type { FinanceRange } from "@/lib/finance-range";
import type { Expense, GymIncome } from "@/types/finance";

export function FinanceTransactions({
  range,
  income,
  expenses,
  loading,
  error,
  onRetry,
  onOpen,
}: {
  range: FinanceRange;
  income: readonly GymIncome[] | undefined;
  expenses: readonly Expense[] | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  onOpen: (row: FinanceActivity) => void;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ActivityKind>("all");
  const [method, setMethod] = useState<ActivityMethod>("all");
  const [sort, setSort] = useState<ActivitySort>("newest");
  const rows = income && expenses
    ? filterActivities(inPaidRange(toActivities(income, expenses), range), { query, kind, method, sort })
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <Input
          aria-label="Search member or transaction"
          placeholder="Search member or transaction"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="lg:max-w-xs"
        />
        <Select items={ACTIVITY_KINDS} value={kind} onValueChange={(value) => setKind(parseActivityKind(value))}>
          <SelectTrigger aria-label="Type" className="lg:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_KINDS.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select items={ACTIVITY_METHODS} value={method} onValueChange={(value) => setMethod(parseActivityMethod(value))}>
          <SelectTrigger aria-label="Payment method" className="lg:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_METHODS.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select items={ACTIVITY_SORTS} value={sort} onValueChange={(value) => setSort(parseActivitySort(value))}>
          <SelectTrigger aria-label="Sort" className="lg:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_SORTS.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          className="lg:ml-auto"
          disabled={rows.length === 0}
          onClick={() => downloadCsv(`transactions-${range.from}-${range.to}.csv`, activitiesCsv(rows))}
        >
          Export
        </Button>
      </div>
      {loading ? <Skeleton className="h-40 w-full rounded-xl" /> : null}
      {error ? <ErrorBlock message={getErrorMessage(error)} onRetry={onRetry} /> : null}
      {income && expenses && rows.length === 0 ? (
        <EmptyBlock title="No transactions match." description="Try another search, type, or date range." />
      ) : null}
      {rows.length > 0 ? <FinanceActivityTable rows={rows} onOpen={onOpen} /> : null}
    </div>
  );
}
