"use client";

import { useState } from "react";
import { categoryTotals, inPaidRange } from "@/components/finance/dashboard-model";
import { barShare } from "@/components/finance/ledger-view";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { ExpenseDialog } from "@/components/owner/expense-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/api/client";
import { formatDay, formatPaise } from "@/lib/format";
import type { FinanceRange } from "@/lib/finance-range";
import type { Expense } from "@/types/finance";

export function FinanceExpenses({
  range,
  expenses,
  loading,
  error,
  onRetry,
  cursor,
  nextCursor,
  onFirst,
  onNext,
}: {
  range: FinanceRange;
  expenses: readonly Expense[] | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  cursor: string;
  nextCursor: string | null;
  onFirst: () => void;
  onNext: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rows = expenses ? [...inPaidRange(expenses, range)].sort((left, right) => left.paidOn.localeCompare(right.paidOn)) : [];
  const categories = expenses ? categoryTotals(expenses, range) : [];
  const peak = Math.max(...categories.map((category) => category.amountPaise), 1);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Expenses</h2>
        <Button type="button" onClick={() => setOpen(true)}>Add expense</Button>
      </div>
      <ExpenseDialog open={open} onOpenChange={setOpen} />
      {loading ? <Skeleton className="h-40 w-full rounded-xl" /> : null}
      {error ? <ErrorBlock message={getErrorMessage(error)} onRetry={onRetry} /> : null}
      {expenses && rows.length === 0 ? (
        <EmptyBlock title="No expenses yet." description="No expenses have been recorded for this period." />
      ) : null}
      {categories.length > 0 ? (
        <section className="rounded-xl border border-border bg-card px-4 py-4">
          <h3 className="text-sm font-medium">By category</h3>
          <ul className="mt-3 flex flex-col gap-2">
            {categories.map((category, index) => (
              <li key={category.category} className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <span className="truncate">{category.category}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className={index === 0 ? "block h-full rounded-full bg-primary" : "block h-full rounded-full bg-foreground/30"}
                    style={{ width: `${barShare(category.amountPaise, peak)}%` }}
                  />
                </span>
                <span className="tabular-nums">{formatPaise(category.amountPaise)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {rows.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((expense) => (
              <TableRow key={expense.id} className="h-12">
                <TableCell className="tabular-nums">{formatDay(expense.paidOn)}</TableCell>
                <TableCell>{expense.category}</TableCell>
                <TableCell className="max-w-xs whitespace-normal text-muted-foreground">
                  {expense.notes && expense.notes.length > 0 ? expense.notes : "—"}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatPaise(expense.amountPaise)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      <PageControls cursor={cursor} nextCursor={nextCursor} onFirst={onFirst} onNext={onNext} />
    </div>
  );
}
