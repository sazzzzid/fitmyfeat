"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense, useEffect, useRef, useState } from "react";
import { FailSubscriptionDialog } from "@/components/admin/fail-subscription-dialog";
import { MarkPaidDialog, type MarkPaidSelection } from "@/components/admin/mark-paid-dialog";
import {
  canMarkSubscriptionFailed,
  subscriptionAction,
  type SubscriptionFilter,
} from "@/components/admin/subscription-actions";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, LoadingBlock, QueryResult } from "@/components/layout/page-states";
import { SubscriptionStatusText } from "@/components/layout/subscription-status-text";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { queryKeys } from "@/lib/api/query-keys";
import { getSubscriptions } from "@/lib/api/subscriptions";
import { formatDate, formatPaise } from "@/lib/format";
import type { AdminSubscription } from "@/types/subscription";

export function SubscriptionsTable({ filter, query = "" }: { filter: SubscriptionFilter; query?: string }) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <SubscriptionsTableBody filter={filter} query={query} />
    </Suspense>
  );
}

function SubscriptionsTableBody({ filter, query }: { filter: SubscriptionFilter; query: string }) {
  const { can } = usePermissions();
  const canFail = can(PERMISSIONS.MANAGE_PLATFORM_FINANCE);
  const [selection, setSelection] = useState<MarkPaidSelection | null>(null);
  const [failTarget, setFailTarget] = useState<AdminSubscription | null>(null);
  const { cursor, setCursor } = useListCursor();
  const listKey = `${filter}|${query}`;
  const seen = useRef(listKey);
  useEffect(() => {
    if (seen.current === listKey) {
      return;
    }
    seen.current = listKey;
    setCursor(null);
  }, [listKey, setCursor]);
  const subscriptions = useQuery({
    queryKey: queryKeys.subscriptionsList(filter, query, cursor),
    queryFn: () => getSubscriptions(filter === "all" ? undefined : filter, query, cursor),
  });

  return (
    <QueryResult
      isLoading={subscriptions.isLoading}
      isError={subscriptions.isError}
      error={subscriptions.error}
      onRetry={() => void subscriptions.refetch()}
    >
      {subscriptions.data && subscriptions.data.subscriptions.length === 0 ? (
        <EmptyBlock
          title={
            query.trim().length > 0
              ? "No subscriptions match this search."
              : filter === "all"
                ? "No subscriptions found."
                : "No subscriptions match this filter."
          }
        />
      ) : subscriptions.data ? (
        <>
          <p className="text-sm text-muted-foreground">
            {subscriptions.data.subscriptions.length === 1
              ? "1 subscription"
              : `${subscriptions.data.subscriptions.length} subscriptions`}
          </p>
          <div className="overflow-hidden rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gym</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Price / month</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Period end</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscriptions.data.subscriptions.map((subscription) => {
                const action = subscriptionAction(subscription.status);
                const fail = canFail && canMarkSubscriptionFailed(subscription.status);
                return (
                  <TableRow key={subscription.id}>
                    <TableCell>
                      <p className="font-medium">{subscription.gymName ?? "Unnamed gym"}</p>
                      <p className="text-xs text-muted-foreground">{subscription.ownerEmail}</p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{subscription.planName}</p>
                      <p className="text-xs text-muted-foreground">{subscription.planCode}</p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatPaise(subscription.priceMonthlyPaise)}</TableCell>
                    <TableCell>
                      <SubscriptionStatusText status={subscription.status} />
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {subscription.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {action || fail ? (
                        <div className="flex justify-end gap-2">
                          {fail ? (
                            <Button type="button" variant="outline" onClick={() => setFailTarget(subscription)}>
                              Mark failed
                            </Button>
                          ) : null}
                          {action ? (
                            <Button
                              type="button"
                              variant={action === "mark_paid" ? "default" : "outline"}
                              onClick={() => setSelection({ action, subscription })}
                            >
                              {action === "mark_paid" ? "Mark paid" : "Renew"}
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
          <PageControls
            cursor={cursor}
            nextCursor={subscriptions.data.nextCursor}
            onFirst={() => setCursor(null)}
            onNext={() => setCursor(subscriptions.data?.nextCursor ?? null)}
          />
          <MarkPaidDialog
            selection={selection}
            onOpenChange={(open) => {
              if (!open) {
                setSelection(null);
              }
            }}
          />
          <FailSubscriptionDialog
            subscription={failTarget}
            onOpenChange={(open) => {
              if (!open) {
                setFailTarget(null);
              }
            }}
          />
        </>
      ) : null}
    </QueryResult>
  );
}
