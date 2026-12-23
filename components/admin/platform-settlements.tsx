"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FinancePanel } from "@/components/admin/finance-panel";
import { QueryResult } from "@/components/layout/page-states";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { createSettlement, getSettlements } from "@/features/gym-finance";
import { queryKeys } from "@/lib/api/query-keys";
import { currentUtcMonth, settlementMonthError } from "@/lib/finance-range";
import { formatDateTime, formatMonth, formatRupees } from "@/lib/format";

export function PlatformSettlements() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(currentUtcMonth());
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const settlements = useQuery({
    queryKey: queryKeys.platformSettlements,
    queryFn: getSettlements,
  });
  const settle = useMutation({
    mutationFn: (value: string) => createSettlement(value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.platformFinance });
      toast.add({ title: "Settlement recorded.", type: "success" });
      setConfirming(false);
    },
  });

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = settlementMonthError(month);
    setError(next);
    if (!next) {
      setConfirming(true);
    }
  }

  return (
    <FinancePanel
      title="Settlements"
      description="Record monthly platform commission settlements."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-2 border-b border-border bg-muted/30 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5 sm:w-52">
            <Label htmlFor="settlement-month" className="text-xs text-muted-foreground">
              Month
            </Label>
            <Input
              id="settlement-month"
              type="month"
              autoComplete="off"
              className="h-9"
              max={currentUtcMonth()}
              value={month}
              aria-invalid={error ? true : undefined}
              onChange={(event) => {
                setMonth(event.target.value);
                setError(null);
              }}
            />
          </div>
          <Button type="submit" className="h-9 px-4">
            Record settlement
          </Button>
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">{error}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            The server calculates the commission still paid in the month. A month can be settled once.
          </p>
        )}
      </form>
      <QueryResult
        isLoading={settlements.isLoading}
        isError={settlements.isError}
        error={settlements.error}
        onRetry={() => void settlements.refetch()}
      >
        {settlements.data && settlements.data.settlements.length === 0 ? (
          <div className="px-5 py-5">
            <p className="font-medium">No settlements yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Monthly settlement records will appear here.</p>
          </div>
        ) : settlements.data ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-10 px-5 text-xs text-muted-foreground">Month</TableHead>
                <TableHead className="h-10 px-3 text-right text-xs text-muted-foreground">Commission</TableHead>
                <TableHead className="h-10 px-3 text-xs text-muted-foreground">Status</TableHead>
                <TableHead className="h-10 px-5 text-xs text-muted-foreground">Recorded</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settlements.data.settlements.map((settlement) => (
                <TableRow key={settlement.id} className="h-12">
                  <TableCell className="px-5 font-medium">{formatMonth(settlement.month)}</TableCell>
                  <TableCell className="px-3 text-right tabular-nums">{formatRupees(settlement.amount)}</TableCell>
                  <TableCell className="px-3">
                    <Badge variant="secondary" className="gap-1.5 bg-success/10 text-success">
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                      Settled
                    </Badge>
                  </TableCell>
                  <TableCell className="px-5 tabular-nums text-muted-foreground">
                    {formatDateTime(settlement.settledAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </QueryResult>
      <AlertDialog
        open={confirming}
        onOpenChange={(open) => {
          if (!open) {
            settle.reset();
            setConfirming(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Record settlement</AlertDialogTitle>
            <AlertDialogDescription>
              Records the commission still paid in {formatMonth(month)}. The amount is calculated by the server. A month can be settled once.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {settle.isError ? (
            <p className="text-sm text-destructive" role="alert">{getErrorMessage(settle.error)}</p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={settle.isPending}>Cancel</AlertDialogCancel>
            <Button type="button" disabled={settle.isPending} onClick={() => settle.mutate(month)}>
              {settle.isPending ? "Recording" : "Record settlement"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FinancePanel>
  );
}
