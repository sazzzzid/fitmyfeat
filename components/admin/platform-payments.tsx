"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  ALL_GYMS,
  chargeGymName,
  chargesCsv,
  paymentCountLabel,
  shortId,
  type FinanceFilters,
} from "@/components/admin/finance-model";
import { FinancePanel } from "@/components/admin/finance-panel";
import { chargeStatusLabel } from "@/components/finance/labels";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { LoadingBlock, QueryResult } from "@/components/layout/page-states";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getPlatformPayments, refundPlatformCharge } from "@/lib/api/finance";
import { downloadCsv } from "@/lib/csv";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime, formatPaise } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ChargeStatus, PlatformCharge } from "@/types/finance";

const BADGE: Record<ChargeStatus, { variant: "secondary" | "destructive" | "default"; className: string }> = {
  paid: { variant: "secondary", className: "bg-success/10 text-success" },
  failed: { variant: "destructive", className: "" },
  refunded: { variant: "secondary", className: "text-muted-foreground" },
};

function ChargeBadge({ status }: { status: ChargeStatus }) {
  const style = BADGE[status];
  return (
    <Badge variant={style.variant} className={cn("gap-1.5", style.className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {chargeStatusLabel(status)}
    </Badge>
  );
}

function Secondary({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

export function PlatformPayments({ filters }: { filters: FinanceFilters }) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <PlatformPaymentsBody filters={filters} />
    </Suspense>
  );
}

function PlatformPaymentsBody({ filters }: { filters: FinanceFilters }) {
  const [refundTarget, setRefundTarget] = useState<PlatformCharge | null>(null);
  const { cursor, setCursor } = useListCursor();
  const filterKey = `${filters.status}|${filters.from}|${filters.to}|${filters.gymId}`;
  const seen = useRef(filterKey);
  useEffect(() => {
    if (seen.current === filterKey) {
      return;
    }
    seen.current = filterKey;
    setCursor(null);
  }, [filterKey, setCursor]);
  const payments = useQuery({
    queryKey: queryKeys.platformPayments(filters.status, filters.from, filters.to, filters.gymId, cursor),
    queryFn: () =>
      getPlatformPayments(
        {
          status: filters.status === "all" ? undefined : filters.status,
          from: filters.from,
          to: filters.to,
          gymId: filters.gymId === ALL_GYMS ? undefined : filters.gymId,
        },
        cursor,
      ),
  });
  const rows = payments.data?.payments ?? [];
  const narrowed = filters.status !== "all" || filters.gymId !== ALL_GYMS;

  return (
    <FinancePanel
      title="Payments"
      description="Track subscription payments and manage refunds."
      action={
        <div className="flex items-center gap-3">
          {payments.data ? <span>{paymentCountLabel(rows.length)}</span> : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-foreground"
            disabled={rows.length === 0}
            onClick={() => downloadCsv(`platform-payments-${filters.from}-${filters.to}.csv`, chargesCsv(rows))}
          >
            <Download />
            Export
          </Button>
        </div>
      }
    >
      <QueryResult
        isLoading={payments.isLoading}
        isError={payments.isError}
        error={payments.error}
        onRetry={() => void payments.refetch()}
      >
        {payments.data && rows.length === 0 ? (
          <div className="px-5 py-6">
            <p className="font-medium">{narrowed ? "No payments match these filters." : "No payments yet."}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {narrowed
                ? "Try a wider date range, another status, or all gyms."
                : "Subscription payments will appear here."}
            </p>
          </div>
        ) : payments.data ? (
          <>
          <Table className="min-w-[60rem]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-10 px-5 text-xs text-muted-foreground">Date</TableHead>
                <TableHead className="h-10 px-3 text-xs text-muted-foreground">Gym</TableHead>
                <TableHead className="h-10 px-3 text-xs text-muted-foreground">Subscription</TableHead>
                <TableHead className="h-10 px-3 text-right text-xs text-muted-foreground">Amount</TableHead>
                <TableHead className="h-10 px-3 text-right text-xs text-muted-foreground">Commission</TableHead>
                <TableHead className="h-10 px-3 text-xs text-muted-foreground">Status</TableHead>
                <TableHead className="h-10 px-3 text-xs text-muted-foreground">Refunded</TableHead>
                <TableHead className="h-10 px-5 text-right text-xs text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((charge) => (
                <TableRow key={charge.id} className="h-14">
                  <TableCell className="px-5 tabular-nums">{formatDateTime(charge.recordedAt)}</TableCell>
                  <TableCell className="px-3">
                    <p className="font-medium">{chargeGymName(charge)}</p>
                    <Secondary>ID {shortId(charge.gymId)}</Secondary>
                  </TableCell>
                  <TableCell className="px-3">
                    <p>{charge.planName}</p>
                    <Secondary>#{shortId(charge.subscriptionId)}</Secondary>
                  </TableCell>
                  <TableCell className="px-3 text-right font-medium tabular-nums">
                    {formatPaise(charge.amountPaise)}
                  </TableCell>
                  <TableCell className="px-3 text-right tabular-nums">
                    <p>{formatPaise(charge.commissionPaise)}</p>
                    <Secondary>{charge.commissionPercent}%</Secondary>
                  </TableCell>
                  <TableCell className="px-3">
                    <ChargeBadge status={charge.status} />
                  </TableCell>
                  <TableCell className="px-3 tabular-nums text-muted-foreground">
                    {charge.refundedAt ? formatDateTime(charge.refundedAt) : "—"}
                  </TableCell>
                  <TableCell className="px-5 text-right">
                    {charge.status === "paid" ? (
                      <Button type="button" variant="outline" size="sm" onClick={() => setRefundTarget(charge)}>
                        Refund
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="px-5 py-4">
            <PageControls
              cursor={cursor}
              nextCursor={payments.data?.nextCursor}
              onFirst={() => setCursor(null)}
              onNext={() => setCursor(payments.data?.nextCursor ?? null)}
            />
          </div>
          </>
        ) : null}
      </QueryResult>
      <RefundChargeDialog
        charge={refundTarget}
        onOpenChange={(open) => {
          if (!open) {
            setRefundTarget(null);
          }
        }}
      />
    </FinancePanel>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-all">{value}</dd>
    </div>
  );
}

function RefundChargeDialog({
  charge,
  onOpenChange,
}: {
  charge: PlatformCharge | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const refund = useMutation({
    mutationFn: (target: PlatformCharge) => refundPlatformCharge(target.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.platformFinance });
      toast.add({ title: "Charge refunded.", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={charge !== null}
      onOpenChange={(open) => {
        if (!open) {
          refund.reset();
        }
        onOpenChange(open);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Refund charge</AlertDialogTitle>
          <AlertDialogDescription>
            Refunds the full amount. The subscription end date does not change.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {charge ? (
          <dl className="space-y-2 rounded-lg border border-border px-4 py-3 text-sm">
            <Detail label="Amount" value={formatPaise(charge.amountPaise)} />
            <Detail label="Commission" value={formatPaise(charge.commissionPaise)} />
            <Detail label="Gym" value={charge.gymName ? `${charge.gymName} (${charge.gymId})` : charge.gymId} />
          </dl>
        ) : null}
        {refund.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(refund.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={refund.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!charge || refund.isPending}
            onClick={() => {
              if (charge) {
                refund.mutate(charge);
              }
            }}
          >
            {refund.isPending ? "Refunding" : "Refund"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
