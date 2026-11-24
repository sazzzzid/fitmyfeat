"use client";

import { useQuery } from "@tanstack/react-query";
import { gymTitle, paymentMethodLabel } from "@/components/finance/labels";
import { LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api/client";
import { getInvoice, getReceipt } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDay, formatPaise } from "@/lib/format";
import type { Invoice, Receipt } from "@/types/finance";

export type PaymentDocumentSelection = { paymentId: string; kind: "invoice" | "receipt" } | null;

export function PaymentDocumentDialog({
  selection,
  onOpenChange,
}: {
  selection: PaymentDocumentSelection;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog
      open={selection !== null}
      onOpenChange={(open) => {
        if (!open) {
          onOpenChange(false);
        }
      }}
    >
      <DialogContent className="print-root sm:max-w-lg">
        {selection ? (
          <PaymentDocumentBody paymentId={selection.paymentId} kind={selection.kind} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PaymentDocumentBody({ paymentId, kind }: { paymentId: string; kind: "invoice" | "receipt" }) {
  if (kind === "invoice") {
    return <InvoiceDocument paymentId={paymentId} />;
  }
  return <ReceiptDocument paymentId={paymentId} />;
}

function InvoiceDocument({ paymentId }: { paymentId: string }) {
  const invoice = useQuery({
    queryKey: queryKeys.gymInvoice(paymentId),
    queryFn: () => getInvoice(paymentId),
  });

  return (
    <DocumentFrame
      title="Invoice"
      gymName={invoice.data?.gymName}
      isLoading={invoice.isLoading}
      error={invoice.error}
      isError={invoice.isError || !invoice.data}
      onRetry={() => void invoice.refetch()}
    >
      {invoice.data ? <InvoiceBody invoice={invoice.data} /> : null}
    </DocumentFrame>
  );
}

function ReceiptDocument({ paymentId }: { paymentId: string }) {
  const receipt = useQuery({
    queryKey: queryKeys.gymReceipt(paymentId),
    queryFn: () => getReceipt(paymentId),
  });

  return (
    <DocumentFrame
      title="Receipt"
      gymName={receipt.data?.gymName}
      isLoading={receipt.isLoading}
      error={receipt.error}
      isError={receipt.isError || !receipt.data}
      onRetry={() => void receipt.refetch()}
    >
      {receipt.data ? <ReceiptBody receipt={receipt.data} /> : null}
    </DocumentFrame>
  );
}

function DocumentFrame({
  title,
  gymName,
  isLoading,
  isError,
  error,
  onRetry,
  children,
}: {
  title: string;
  gymName: string | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  if (isLoading) {
    return (
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Loading.</DialogDescription>
        <LoadingBlock />
      </DialogHeader>
    );
  }
  if (isError || gymName === undefined) {
    return (
      <div className="space-y-3" role="alert">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{getErrorMessage(error)}</DialogDescription>
        </DialogHeader>
        <Button type="button" variant="outline" className="print-hidden" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <article className="space-y-6">
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
        <DialogDescription>{gymTitle(gymName)}</DialogDescription>
      </DialogHeader>
      {children}
      <div className="print-hidden">
        <Button type="button" variant="outline" onClick={() => window.print()}>
          Print
        </Button>
      </div>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

function InvoiceBody({ invoice }: { invoice: Invoice }) {
  return (
    <dl className="space-y-3 text-sm">
      <Row label="Member" value={invoice.memberName} />
      <Row label="Product" value={invoice.productName} />
      <Row label="List price" value={formatPaise(invoice.listPricePaise)} />
      <Row label="Amount received" value={formatPaise(invoice.amountReceivedPaise)} />
      <Row label="Paid on" value={formatDay(invoice.paidOn)} />
      <Row label="Method" value={paymentMethodLabel(invoice.method)} />
      <Row label="Payment" value={invoice.paymentId} />
    </dl>
  );
}

function ReceiptBody({ receipt }: { receipt: Receipt }) {
  return (
    <dl className="space-y-3 text-sm">
      <Row label="Member" value={receipt.memberName} />
      <Row label="Amount received" value={formatPaise(receipt.amountReceivedPaise)} />
      <Row label="Paid on" value={formatDay(receipt.paidOn)} />
      <Row label="Method" value={paymentMethodLabel(receipt.method)} />
      <Row label="Payment" value={receipt.paymentId} />
    </dl>
  );
}
