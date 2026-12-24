"use client";

import Link from "next/link";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { marketplacePaymentPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { formatRupees } from "@/lib/format";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import { paymentWarnings } from "@/features/marketplace/payments/lib/manual-upi";
import { reservationStatusLabel } from "@/features/marketplace/reservations";
import type { PaymentQueueItem } from "@/features/marketplace/payments/types/marketplace-payment";
import { usePaymentVerifications } from "@/features/marketplace/payments/api/payments.hooks";

export function PaymentQueue() {
  const queue = usePaymentVerifications();

  if (queue.isPending) {
    return <LoadingBlock />;
  }
  if (queue.isError) {
    return <ErrorBlock message={getErrorMessage(queue.error)} onRetry={() => void queue.refetch()} />;
  }
  if (!queue.data) {
    return null;
  }
  if (queue.data.verifications.length === 0) {
    return <EmptyBlock title="No payments are waiting for review." description="Payments still waiting for the member stay on Reservations." />;
  }

  return (
    <ul className="space-y-3">
      {queue.data.verifications.map((item) => (
        <li key={item.reservationId}>
          <PaymentQueueRow item={item} />
        </li>
      ))}
    </ul>
  );
}

function PaymentQueueRow({ item }: { item: PaymentQueueItem }) {
  const warnings = paymentWarnings({
    duplicateUtr: item.duplicateUtr,
    duplicateScreenshot: item.duplicateScreenshot,
    utrMissing: item.utrMissing,
    amountMatches: item.amountMatches,
    hasAttempt: item.submittedAt !== null || item.reportedAmount !== null,
  });
  return (
    <article className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{item.reservationNumber || item.reservationId}</h2>
        <p className="text-sm">{reservationStatusLabel(item.status)}</p>
      </div>
      <p className="text-sm">{item.memberName ?? "Member"} · {item.productName ?? "Product"}</p>
      <p className="text-sm">
        Expected {formatRupees(item.expectedAmount)} · Reported {item.reportedAmount === null ? "Not recorded" : formatRupees(item.reportedAmount)}
      </p>
      <p className="text-sm text-muted-foreground">
        {item.utr ? `UTR ${item.utr}` : "No UTR"}
        {item.submittedAt ? ` · ${formatMarketplaceTime(item.submittedAt)}` : ""}
      </p>
      {item.escalated ? <p className="text-sm">Deadline passed. This review is still open.</p> : null}
      {warnings.length > 0 ? (
        <ul className="space-y-1">
          {warnings.map((warning) => (
            <li key={warning.id} className="text-sm text-warning">● {warning.message}</li>
          ))}
        </ul>
      ) : null}
      <Link href={marketplacePaymentPath(item.reservationId)} className="text-sm text-primary-strong underline-offset-4 hover:underline">
        Review
      </Link>
    </article>
  );
}
