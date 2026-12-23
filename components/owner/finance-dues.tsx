"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  loadedMembersLabel,
  OUTSTANDING_SORTS,
  parseOutstandingSort,
  sortNeedsAllPages,
  sortOutstanding,
  type OutstandingSort,
} from "@/components/finance/ledger-view";
import { LoadMoreButton } from "@/components/layout/load-more-button";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { useAllOutstanding, useOutstanding } from "@/components/owner/finance-queries";
import { RemindMemberDialog } from "@/components/owner/remind-member-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { memberPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { formatDay, formatRupees } from "@/lib/format";
import type { OutstandingMember } from "@/types/finance";

const STATUS_LABEL: Record<OutstandingMember["membershipStatus"], string> = {
  active: "Active",
  expiringSoon: "Expiring Soon",
  frozen: "Frozen",
  expired: "Expired",
  none: "No membership",
};

/**
 * Name search is sent as `q`. Product, due date, and status come from the response.
 * The default sort is the server order, one page per Load more. Any other sort loads every page for the
 * search first and sorts the whole list. Until that finishes the old order stays, with a loading state.
 */
export function FinanceDues() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [sort, setSort] = useState<OutstandingSort>("unpaid");
  const [remind, setRemind] = useState<{ memberId: string; fullName: string } | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setApplied(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const outstanding = useOutstanding(applied);
  const pages = outstanding.data?.pages;
  const members = pages?.flatMap((page) => page.members) ?? [];
  const needsAll = sortNeedsAllPages(sort);
  const all = useAllOutstanding(applied, needsAll);
  // A retry after an error keeps the error status while it fetches, so it counts as loading too.
  const allLoading = needsAll && (all.isPending || (all.isError && all.isFetching));
  const allFailed = needsAll && all.isError && !all.isFetching;
  const sorted = needsAll && all.data && !allLoading && !allFailed;
  const visible = sorted ? sortOutstanding(all.data.members, sort) : sortOutstanding(members, "unpaid");
  const total = sorted ? all.data.total : (pages?.[0]?.total ?? 0);

  if (pages && members.length === 0 && applied.length === 0) {
    return <EmptyBlock title="All members are paid up." description="Nobody has an unpaid gap right now." />;
  }

  return (
    <div className="flex flex-col gap-4">
      {pages ? (
        <p className="text-sm">
          <span className="font-medium tabular-nums">{formatRupees(total)}</span>
          {" "}pending from {sorted ? loadedMembersLabel(visible.length, false) : loadedMembersLabel(visible.length, outstanding.hasNextPage)}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          aria-label="Search member"
          placeholder="Search member"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="sm:max-w-xs"
        />
        <Select
          items={OUTSTANDING_SORTS}
          value={sort}
          disabled={allLoading}
          onValueChange={(value) => setSort(parseOutstandingSort(value))}
        >
          <SelectTrigger aria-label="Sort" className="sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OUTSTANDING_SORTS.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {allLoading ? (
        <p role="status" className="text-sm text-muted-foreground">Loading every pending due to sort the full list…</p>
      ) : null}
      {allFailed ? (
        <ErrorBlock
          message={`Could not load every due to sort, so the list keeps its previous order. ${getErrorMessage(all.error)}`}
          onRetry={() => void all.refetch()}
        />
      ) : null}
      {outstanding.isLoading || allLoading ? <Skeleton className="h-40 w-full rounded-xl" /> : null}
      {outstanding.isError ? (
        <ErrorBlock message={getErrorMessage(outstanding.error)} onRetry={() => void outstanding.refetch()} />
      ) : null}
      {pages && !outstanding.isError && !allLoading && visible.length === 0 ? <EmptyBlock title="No members match that search." /> : null}
      {visible.length > 0 && !allLoading ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Due amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((member) => (
              <TableRow key={member.memberId} className="h-12">
                <TableCell className="font-medium">{member.fullName}</TableCell>
                <TableCell>{member.productName ?? "—"}</TableCell>
                <TableCell className="tabular-nums">{member.dueOn ? formatDay(member.dueOn) : "—"}</TableCell>
                <TableCell>{STATUS_LABEL[member.membershipStatus]}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupees(member.unpaidAmount)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setRemind(member)}>
                      Remind
                    </Button>
                    {member.memberId ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(memberPath(member.memberId))}
                      >
                        View member
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      {!sorted && !allLoading && !outstanding.isError && outstanding.hasNextPage ? (
        <LoadMoreButton loading={outstanding.isFetchingNextPage} onClick={() => void outstanding.fetchNextPage()} />
      ) : null}
      <RemindMemberDialog member={remind} onOpenChange={(open) => { if (!open) setRemind(null); }} />
    </div>
  );
}
