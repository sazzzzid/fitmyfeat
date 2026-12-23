"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { incomeActionLabel, ledgerKindLabel, paymentMethodLabel } from "@/features/gym-finance/constants";
import type { FinanceActivity } from "@/features/gym-finance/lib/dashboard-model";
import { PaymentDocumentDialog, type PaymentDocumentSelection } from "@/features/gym-finance/components/payment-document";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ROUTES } from "@/constants/routes";
import { formatDay, formatRupees } from "@/lib/format";

export function FinanceTransactionSheet({
  activity,
  onOpenChange,
}: {
  activity: FinanceActivity | null;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [document, setDocument] = useState<PaymentDocumentSelection>(null);

  return (
    <>
      <Sheet
        open={activity !== null}
        onOpenChange={(open) => {
          if (!open) {
            onOpenChange(false);
          }
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          {activity ? (
            <>
              <SheetHeader>
                <SheetTitle>{activity.kind === "income" ? "Payment details" : "Expense details"}</SheetTitle>
                <SheetDescription>{ledgerKindLabel(activity.kind)}</SheetDescription>
              </SheetHeader>
              <dl className="flex flex-col gap-3 px-4 text-sm">
                <Detail label={activity.kind === "income" ? "Member" : "Category"} value={activity.title} />
                {activity.kind === "income" ? <Detail label="Product" value={activity.detail} /> : null}
                {activity.action ? <Detail label="Action" value={incomeActionLabel(activity.action)} /> : null}
                {activity.listPrice !== null ? (
                  <Detail label="List price" value={formatRupees(activity.listPrice)} />
                ) : null}
                <Detail
                  label={activity.kind === "income" ? "Received" : "Amount"}
                  value={formatRupees(activity.amount)}
                />
                <Detail label="Payment method" value={activity.method ? paymentMethodLabel(activity.method) : "—"} />
                <Detail label="Paid on" value={formatDay(activity.paidOn)} />
                {activity.kind === "expense" && activity.notes ? <Detail label="Notes" value={activity.notes} /> : null}
              </dl>
              <div className="mt-auto flex flex-col gap-2 p-4">
                {activity.paymentId ? (
                  <DocumentActions
                    paymentId={activity.paymentId}
                    onOpen={setDocument}
                  />
                ) : null}
                {activity.memberId ? (
                  <Button
                    type="button"
                    onClick={() => router.push(`${ROUTES.ownerMembers}?q=${encodeURIComponent(activity.title)}`)}
                  >
                    View member
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
      <PaymentDocumentDialog
        selection={document}
        onOpenChange={(open) => {
          if (!open) {
            setDocument(null);
          }
        }}
      />
    </>
  );
}

function DocumentActions({
  paymentId,
  onOpen,
}: {
  paymentId: string;
  onOpen: (selection: PaymentDocumentSelection) => void;
}) {
  return (
    <>
      <Button type="button" variant="outline" onClick={() => onOpen({ paymentId, kind: "invoice" })}>
        Invoice
      </Button>
      <Button type="button" variant="outline" onClick={() => onOpen({ paymentId, kind: "receipt" })}>
        Receipt
      </Button>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
