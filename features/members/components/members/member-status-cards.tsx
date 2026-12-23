"use client";

import Link from "next/link";
import { isMemberGymBlocked } from "@/features/members/components/members/member-access";
import { MEMBER_SUMMARY_CARDS, memberSummaryHref } from "@/features/members/components/members/member-summary";
import { MemberGymBlocked } from "@/features/members/components/members/member-gym-blocked";
import { QueryResult } from "@/components/layout/page-states";
import type { MemberListFilter } from "@/features/members/lib/member-filter";
import { useMemberSummary } from "@/features/members/api/members.hooks";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Counts come from `GET /members/summary`. The member list is not a count. */
export function MemberStatusCards({ selected }: { selected?: MemberListFilter }) {
  const summary = useMemberSummary();

  if (summary.isError && isMemberGymBlocked(summary.error)) {
    return <MemberGymBlocked />;
  }

  return (
    <QueryResult
      isLoading={summary.isLoading}
      isError={summary.isError}
      error={summary.error}
      onRetry={() => void summary.refetch()}
    >
      {summary.data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MEMBER_SUMMARY_CARDS.map((card) => {
            const current = selected === card.filter;
            return (
              <Link
                key={card.field}
                href={memberSummaryHref(card.filter)}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "rounded-xl border bg-card px-5 py-4 transition-colors hover:bg-muted/40",
                  current ? "border-primary" : "border-border",
                )}
              >
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className={cn("mt-2 text-2xl font-semibold tabular-nums", current && "text-primary-strong")}>
                  {formatCount(summary.data[card.field])}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{card.detail}</p>
              </Link>
            );
          })}
        </div>
      ) : null}
    </QueryResult>
  );
}
