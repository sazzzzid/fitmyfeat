"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ACTIVITY_KINDS,
  ACTIVITY_METHODS,
  ACTIVITY_SORTS,
  activitiesCsv,
  parseActivityKind,
  parseActivityMethod,
  parseActivitySort,
  transactionActivity,
  type ActivityKind,
  type ActivityMethod,
  type ActivitySort,
  type FinanceActivity,
} from "@/components/finance/dashboard-model";
import { FinanceActivityTable } from "@/components/owner/finance-activity-table";
import { FINANCE_STALE_TIME } from "@/components/owner/finance-queries";
import { LoadMoreButton } from "@/components/layout/load-more-button";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/client";
import { getTransactions } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { downloadCsv } from "@/lib/csv";
import type { FinanceRange } from "@/lib/finance-range";

/** The server filters, searches, and sorts. Each Load more fetches the next 100 rows. */
export function FinanceTransactions({
  range,
  onOpen,
}: {
  range: FinanceRange;
  onOpen: (row: FinanceActivity) => void;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<ActivityKind>("all");
  const [method, setMethod] = useState<ActivityMethod>("all");
  const [sort, setSort] = useState<ActivitySort>("newest");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const transactions = useInfiniteQuery({
    queryKey: queryKeys.gymTransactionsList(range.from, range.to, kind, method, search, sort),
    queryFn: ({ pageParam }) =>
      getTransactions(
        {
          from: range.from,
          to: range.to,
          kind: kind === "all" ? undefined : kind,
          method: method === "all" ? undefined : method,
          q: search,
          sort,
        },
        pageParam,
      ),
    initialPageParam: "",
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: FINANCE_STALE_TIME,
  });
  const rows = transactions.data?.pages.flatMap((page) => page.transactions.map(transactionActivity)) ?? [];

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
      {transactions.isLoading ? <Skeleton className="h-40 w-full rounded-xl" /> : null}
      {transactions.isError ? (
        <ErrorBlock message={getErrorMessage(transactions.error)} onRetry={() => void transactions.refetch()} />
      ) : null}
      {transactions.data && !transactions.isError && rows.length === 0 ? (
        <EmptyBlock title="No transactions match." description="Try another search, type, or date range." />
      ) : null}
      {rows.length > 0 ? <FinanceActivityTable rows={rows} onOpen={onOpen} /> : null}
      {!transactions.isError && transactions.hasNextPage ? (
        <LoadMoreButton loading={transactions.isFetchingNextPage} onClick={() => void transactions.fetchNextPage()} />
      ) : null}
    </div>
  );
}
