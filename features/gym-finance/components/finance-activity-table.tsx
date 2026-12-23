"use client";

import { useRouter } from "next/navigation";
import { Ellipsis } from "lucide-react";
import { incomeActionLabel, ledgerKindLabel, paymentMethodLabel } from "@/features/gym-finance/constants";
import type { FinanceActivity } from "@/features/gym-finance/lib/dashboard-model";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/constants/routes";
import { formatDay, formatRupees } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FinanceActivityTable({
  rows,
  onOpen,
}: {
  rows: readonly FinanceActivity[];
  onOpen: (row: FinanceActivity) => void;
}) {
  const router = useRouter();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Member / Description</TableHead>
          <TableHead className="hidden md:table-cell">Product</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className="hidden sm:table-cell">Action</TableHead>
          <TableHead className="hidden sm:table-cell">Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead className="w-12 text-right">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id} className="h-12">
            <TableCell className="tabular-nums">{formatDay(row.paidOn)}</TableCell>
            <TableCell>
              <button type="button" className="text-left font-medium" onClick={() => onOpen(row)}>
                {row.title}
              </button>
            </TableCell>
            <TableCell className="hidden max-w-48 truncate text-muted-foreground md:table-cell">
              {row.kind === "income" ? row.detail : "—"}
            </TableCell>
            <TableCell>{ledgerKindLabel(row.kind)}</TableCell>
            <TableCell className="hidden sm:table-cell">{row.action ? incomeActionLabel(row.action) : "—"}</TableCell>
            <TableCell className="hidden sm:table-cell">{row.method ? paymentMethodLabel(row.method) : "—"}</TableCell>
            <TableCell
              className={cn(
                "text-right tabular-nums",
                row.kind === "income" ? "text-primary-strong" : "text-muted-foreground",
              )}
            >
              {row.kind === "income" ? `+${formatRupees(row.amount)}` : `−${formatRupees(row.amount)}`}
            </TableCell>
            <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${row.title}`} />}
                >
                  <Ellipsis />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onOpen(row)}>View details</DropdownMenuItem>
                  {row.memberId ? (
                    <DropdownMenuItem
                      onClick={() => router.push(`${ROUTES.ownerMembers}?q=${encodeURIComponent(row.title)}`)}
                    >
                      View member
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
