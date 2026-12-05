"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PrivateBlobImage } from "@/components/marketplace/private-image";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { adminMarketplacePaymentPath } from "@/constants/routes";
import { ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getAdminPaymentProof, getAdminPaymentVerification, getAdminPaymentVerifications } from "@/lib/api/marketplace-payments";
import { queryKeys } from "@/lib/api/query-keys";
import { formatPaise } from "@/lib/format";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import { PAYMENT_PROOF_PURPOSE } from "@/lib/marketplace/compliance";
import { paymentWarnings, reviewStateLabel } from "@/lib/marketplace/manual-upi";
import { reservationStatusLabel } from "@/lib/marketplace/reservation-flow";
import type { AdminPaymentQueueItem, PaymentAttempt, PaymentVerification } from "@/types/marketplace-payment";

export function AdminPaymentReviews() {
  const queue = useQuery({ queryKey: queryKeys.adminPaymentVerifications, queryFn: getAdminPaymentVerifications });
  if (queue.isPending) {
    return <LoadingBlock />;
  }
  if (queue.isError) {
    return <ErrorBlock message={getErrorMessage(queue.error)} onRetry={() => void queue.refetch()} />;
  }
  if (!queue.data || queue.data.verifications.length === 0) {
    return <EmptyBlock title="No payments are waiting for review." />;
  }
  return (
    <ul className="space-y-3">
      {queue.data.verifications.map((item) => (
        <li key={item.reservationId}>
          <AdminPaymentRow item={item} />
        </li>
      ))}
    </ul>
  );
}

function AdminPaymentRow({ item }: { item: AdminPaymentQueueItem }) {
  const warnings = paymentWarnings({
    duplicateUtr: item.duplicateUtr,
    duplicateScreenshot: item.duplicateScreenshot,
    utrMissing: item.utrMissing,
    amountMatches: item.amountMatches,
    hasAttempt: item.reportedPaise !== null,
  });
  return (
    <article className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{item.reservationNumber || item.reservationId}</h2>
        <p className="text-sm">{reservationStatusLabel(item.status)}</p>
      </div>
      <p className="text-sm">{item.gymName ?? "Gym"} · {item.memberName ?? "Member"} · {item.productName ?? "Product"}</p>
      <p className="text-sm">Expected {formatPaise(item.expectedPaise)} · Reported {item.reportedPaise === null ? "Not recorded" : formatPaise(item.reportedPaise)}</p>
      {item.escalated ? <p className="text-sm">Deadline passed. This review is still open.</p> : null}
      {warnings.map((warning) => (
        <p key={warning.id} className="text-sm text-warning">● {warning.message}</p>
      ))}
      <Link href={adminMarketplacePaymentPath(item.reservationId)} className="text-sm text-primary-strong underline-offset-4 hover:underline">View</Link>
    </article>
  );
}

export function AdminPaymentReview({ reservationId }: { reservationId: string }) {
  const review = useQuery({
    queryKey: queryKeys.adminPaymentVerification(reservationId),
    queryFn: () => getAdminPaymentVerification(reservationId),
    enabled: reservationId.length > 0,
  });
  if (reservationId.length === 0) {
    return <EmptyBlock title="Reservation was not found" />;
  }
  if (review.isPending) {
    return <LoadingBlock />;
  }
  if (review.isError) {
    return <ErrorBlock message={getErrorMessage(review.error)} onRetry={() => void review.refetch()} />;
  }
  if (!review.data) {
    return null;
  }
  return <ReadOnlyVerification reservationId={reservationId} review={review.data} />;
}

function ReadOnlyVerification({ reservationId, review }: { reservationId: string; review: PaymentVerification }) {
  const warnings = paymentWarnings({
    duplicateUtr: review.duplicateUtr,
    duplicateScreenshot: review.duplicateScreenshot,
    utrMissing: review.utrMissing,
    amountMatches: review.amountMatches,
    hasAttempt: review.attempts.length > 0,
  });
  return (
    <div className="space-y-6">
      <Link href={ROUTES.adminMarketplacePayments} className="text-sm text-primary-strong underline-offset-4 hover:underline">All reviews</Link>
      <p className="text-sm">Read only. This does not approve, reject, or refund the payment.</p>
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{review.reservationNumber || reservationId}</h2>
          <p className="text-sm">{reservationStatusLabel(review.status)}</p>
        </div>
        <p className="text-sm">{review.memberName ?? "Member"} · {review.productName ?? "Product"}</p>
        <p className="text-sm">Expected {formatPaise(review.expectedPaise)} · Reported {review.reportedPaise === null ? "Not recorded" : formatPaise(review.reportedPaise)}</p>
        {review.utr ? <p className="text-sm">UTR {review.utr}</p> : null}
        {review.payerUpi ? <p className="text-sm">Paid from {review.payerUpi}</p> : null}
        {review.paidToUpi ? <p className="text-sm">Paid to {review.paidToUpi}</p> : null}
        {review.upiId ? <p className="text-sm">Reservation account {review.beneficiaryName ?? ""} · {review.upiId}</p> : null}
        {review.escalated ? <p className="text-sm">The deadline passed and nobody verified this payment. The proof is still here.</p> : null}
        {warnings.map((warning) => (
          <p key={warning.id} className="text-sm text-warning">● {warning.message}</p>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Attempts</h2>
        {review.attempts.length === 0 ? <p className="text-sm text-muted-foreground">No attempts.</p> : null}
        {review.attempts.map((attempt) => (
          <AttemptRow key={attempt.id} attempt={attempt} />
        ))}
      </section>
    </div>
  );
}

function AttemptRow({ attempt }: { attempt: PaymentAttempt }) {
  return (
    <article className="space-y-2 rounded-xl border border-border p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">Attempt {attempt.attemptNumber}</h3>
        <p>{reviewStateLabel(attempt.reviewState)}</p>
      </div>
      <p>Amount {attempt.amountPaise === null ? "Not recorded" : formatPaise(attempt.amountPaise)}</p>
      <p>{attempt.utr ? `UTR ${attempt.utr}` : "No UTR"}</p>
      {attempt.paidAt ? <p>Paid at {formatMarketplaceTime(attempt.paidAt)}</p> : null}
      {attempt.rejectionReason ? <p>Rejected: {attempt.rejectionReason}</p> : null}
      <p className="text-muted-foreground">{formatMarketplaceTime(attempt.createdAt)}</p>
      {attempt.screenshotAvailable ? (
        <div className="space-y-2">
          <p>{PAYMENT_PROOF_PURPOSE}</p>
          <PrivateBlobImage
            queryKey={queryKeys.adminPaymentProof(attempt.id)}
            queryFn={() => getAdminPaymentProof(attempt.id)}
            alt="Payment screenshot"
            missingMessage="Payment screenshot was not found"
          />
        </div>
      ) : null}
    </article>
  );
}
