"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  OUTSTANDING_SORTS,
  parseOutstandingSort,
  sortOutstanding,
  type OutstandingSort,
} from "@/components/finance/ledger-view";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { RemindMemberDialog } from "@/components/owner/remind-member-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getOutstanding } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDay, formatPaise } from "@/lib/format";
import type { OutstandingMember } from "@/types/finance";

const STATUS_LABEL: Record<OutstandingMember["membershipStatus"], string> = {
  active: "Active",
  expiringSoon: "Expiring Soon",
  frozen: "Frozen",
  expired: "Expired",
  none: "No membership",
};

/** Name search is sent as `q`. Product, due date, and status come from the response. */
export function FinanceDues() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <FinanceDuesBody />
    </Suspense>
  );
}

function FinanceDuesBody() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [sort, setSort] = useState<OutstandingSort>("unpaid");
  const [remind, setRemind] = useState<{ memberId: string; fullName: string } | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setApplied(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const { cursor, setCursor } = useListCursor();
  const seen = useRef(applied);
  useEffect(() => {
    if (seen.current === applied) {
      return;
    }
    seen.current = applied;
    setCursor(null);
  }, [applied, setCursor]);
  const outstanding = useQuery({
    queryKey: queryKeys.gymOutstandingQuery(applied, cursor),
    queryFn: () => getOutstanding(applied, cursor),
  });
  const members = outstanding.data?.members ?? [];
  const visible = sortOutstanding(members, sort);

  if (outstanding.isLoading) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }
  if (outstanding.isError) {
    return <ErrorBlock message={getErrorMessage(outstanding.error)} onRetry={() => void outstanding.refetch()} />;
  }
  if (outstanding.data && members.length === 0 && applied.length === 0) {
    return <EmptyBlock title="All members are paid up." description="Nobody has an unpaid gap right now." />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">
        <span className="font-medium tabular-nums">{outstanding.data ? formatPaise(outstanding.data.totalPaise) : ""}</span>
        {" "}pending from {members.length === 1 ? "1 member" : `${formatCount(members.length)} members`}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          aria-label="Search member"
          placeholder="Search member"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="sm:max-w-xs"
        />
        <Select items={OUTSTANDING_SORTS} value={sort} onValueChange={(value) => setSort(parseOutstandingSort(value))}>
          <SelectTrigger aria-label="Sort" className="sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OUTSTANDING_SORTS.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {visible.length === 0 ? (
        <EmptyBlock title="No members match that search." />
      ) : (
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
                <TableCell className="text-right tabular-nums">{formatPaise(member.unpaidPaise)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setRemind(member)}>
                      Remind
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(`${ROUTES.ownerMembers}?q=${encodeURIComponent(member.fullName)}`)}
                    >
                      View member
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <PageControls
        cursor={cursor}
        nextCursor={outstanding.data?.nextCursor}
        onFirst={() => setCursor(null)}
        onNext={() => setCursor(outstanding.data?.nextCursor ?? null)}
      />
      <RemindMemberDialog member={remind} onOpenChange={(open) => { if (!open) setRemind(null); }} />
    </div>
  );
}
