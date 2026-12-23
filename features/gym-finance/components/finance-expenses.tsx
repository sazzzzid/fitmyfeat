"use client";

import { useState } from "react";
import { categoryTotals, inPaidRange, ROW_STEP } from "@/features/gym-finance/lib/dashboard-model";
import { paymentMethodLabel } from "@/features/gym-finance/constants";
import { barShare } from "@/features/gym-finance/components/ledger-view";
import { LoadMoreButton } from "@/components/layout/load-more-button";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { ExpenseDialog } from "@/features/gym-finance/components/expense-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/api/client";
import { formatDay, formatRupees } from "@/lib/format";
import type { FinanceRange } from "@/lib/finance-range";
import type { Expense } from "@/features/gym-finance/types/finance";

/** `expenses` is every row in the range, so the category totals cover the whole period. */
export function FinanceExpenses({
  range,
  expenses,
  loading,
  error,
  onRetry,
}: {
  range: FinanceRange;
  expenses: readonly Expense[] | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(ROW_STEP);
  const rows = expenses
    ? inPaidRange(expenses, range).sort(
        (left, right) => right.paidOn.localeCompare(left.paidOn) || right.createdAt.localeCompare(left.createdAt),
      )
    : [];
  const categories = expenses ? categoryTotals(expenses, range) : [];
  const peak = Math.max(...categories.map((category) => category.amount), 1);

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
        <EmptyBlock title="No expenses in this period." description="Expenses you record for these dates show up here." />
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
                    style={{ width: `${barShare(category.amount, peak)}%` }}
                  />
                </span>
                <span className="tabular-nums">{formatRupees(category.amount)}</span>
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
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, shown).map((expense) => (
              <TableRow key={expense.id} className="h-12">
                <TableCell className="tabular-nums">{formatDay(expense.paidOn)}</TableCell>
                <TableCell>{expense.category}</TableCell>
                <TableCell className="max-w-xs whitespace-normal text-muted-foreground">
                  {expense.notes && expense.notes.length > 0 ? expense.notes : "—"}
                </TableCell>
                <TableCell>{expense.method ? paymentMethodLabel(expense.method) : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupees(expense.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      {rows.length > shown ? <LoadMoreButton onClick={() => setShown(shown + ROW_STEP)} /> : null}
    </div>
  );
}
