"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PaymentInstructions, ReservationQrImage } from "@/components/marketplace/payment-instructions";
import { PrivateBlobImage } from "@/components/marketplace/private-image";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { RestrictionList } from "@/components/marketplace/restrictions";
import { UpiPaymentForm } from "@/components/marketplace/upi-payment-form";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ROUTES, marketplacePickupPath } from "@/constants/routes";
import { FormField } from "@/components/layout/form-field";
import { getErrorMessage } from "@/lib/api/client";
import {
  addPaymentNote,
  correctManualUpiPayment,
  getPaymentVerification,
  rejectManualUpiPayment,
  verifyManualUpiPayment,
} from "@/lib/api/marketplace-payments";
import { getGymReservation, markReservationReady } from "@/lib/api/marketplace-reservations";
import { getGymMarketplace } from "@/lib/api/marketplace";
import { getPaymentProof } from "@/lib/api/marketplace-seller";
import { queryKeys } from "@/lib/api/query-keys";
import { formatPaise } from "@/lib/format";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import { PAYMENT_PROOF_PURPOSE } from "@/lib/marketplace/compliance";
import {
  bankStatusLabel,
  canRecordUpiPayment,
  correctionRequest,
  correctionSchema,
  creditedBlockReason,
  isOpenPaymentReview,
  paymentNoteSchema,
  paymentWarnings,
  reconciliationKindCopy,
  reviewActions,
  reviewStateLabel,
  showsInternalNotes,
} from "@/lib/marketplace/manual-upi";
import { reservationStatusLabel } from "@/lib/marketplace/reservation-flow";
import { counterLinkLabel } from "@/lib/marketplace/counter";
import type { BankStatus, PaymentAttempt, PaymentVerification } from "@/types/marketplace-payment";

export function PaymentDetail({ reservationId }: { reservationId: string }) {
  const queryClient = useQueryClient();
  const reservation = useQuery({
    queryKey: queryKeys.gymReservation(reservationId),
    queryFn: () => getGymReservation(reservationId),
    enabled: reservationId.length > 0,
  });
  const verification = useQuery({
    queryKey: queryKeys.paymentVerification(reservationId),
    queryFn: () => getPaymentVerification(reservationId),
    enabled: reservationId.length > 0,
  });
  const gate = useQuery({ queryKey: queryKeys.gymMarketplace, queryFn: getGymMarketplace });
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<BankStatus | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [correcting, setCorrecting] = useState(false);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentVerification(reservationId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentVerifications });
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymMarketplaceReservations });
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymReservation(reservationId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.inventory });
  }

  async function submitBank(bankStatus: BankStatus) {
    setPending(true);
    setMessage(null);
    setConfirming(null);
    try {
      const next = await verifyManualUpiPayment(reservationId, bankStatus);
      if (bankStatus === "credited" && next.status === "payment_verified") {
        toast.add({ title: "Reservation confirmed. It is not picked up.", type: "success" });
      }
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(false);
      await refresh();
    }
  }

  async function runFulfilment(action: () => Promise<unknown>, title: string) {
    setPending(true);
    setMessage(null);
    try {
      await action();
      toast.add({ title, type: "success" });
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(false);
      await refresh();
    }
  }

  if (reservationId.length === 0) {
    return <EmptyBlock title="Reservation was not found" />;
  }
  if (reservation.isPending || verification.isPending) {
    return <LoadingBlock />;
  }
  if (verification.isError) {
    return <ErrorBlock message={getErrorMessage(verification.error)} onRetry={() => void verification.refetch()} />;
  }
  if (reservation.isError) {
    return <ErrorBlock message={getErrorMessage(reservation.error)} onRetry={() => void reservation.refetch()} />;
  }
  if (!verification.data || !reservation.data) {
    return null;
  }

  const review = verification.data;
  const held = reservation.data;
  const actions = reviewActions(review.status);
  const latest = review.attempts[review.attempts.length - 1] ?? null;
  const advancePaise = typeof held.advancePaise === "number" ? held.advancePaise : review.expectedPaise;
  const upiId = held.upiId ?? review.upiId;
  const recordPayment = canRecordUpiPayment({
    status: review.status,
    paymentMethod: held.paymentMethod,
    deadline: held.paymentDeadline ?? null,
  });
  const creditedReason = creditedBlockReason({
    status: review.status,
    amountMatches: review.amountMatches,
    paidToUpi: review.paidToUpi,
    upiId,
    duplicateUtr: review.duplicateUtr,
  });
  const warnings = paymentWarnings({
    duplicateUtr: review.duplicateUtr,
    duplicateScreenshot: review.duplicateScreenshot,
    utrMissing: review.utrMissing,
    amountMatches: review.amountMatches,
    hasAttempt: latest !== null,
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href={ROUTES.ownerMarketplacePayments} className="text-primary-strong underline-offset-4 hover:underline">All reviews</Link>
        <Link href={ROUTES.ownerMarketplaceReservations} className="text-primary-strong underline-offset-4 hover:underline">Reservations</Link>
        {counterLinkLabel(review.status) ? (
          <Link href={marketplacePickupPath(review.reservationId)} className="text-primary-strong underline-offset-4 hover:underline">
            {counterLinkLabel(review.status)}
          </Link>
        ) : null}
      </div>
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{review.reservationNumber || held.reservationNumber || review.reservationId}</h2>
          <p className="text-sm">{reservationStatusLabel(review.status)}</p>
        </div>
        <p className="text-sm">{review.memberName ?? "Member"} · {review.productName ?? held.productName ?? "Product"}</p>
        {review.utr ? <p className="text-sm">UTR {review.utr}</p> : null}
        {review.payerUpi ? <p className="text-sm">Paid from {review.payerUpi}</p> : null}
        {review.paidToUpi ? <p className="text-sm">Paid to {review.paidToUpi}</p> : null}
        {review.paidAt ? <p className="text-sm text-muted-foreground">Paid at {formatMarketplaceTime(review.paidAt)}</p> : null}
      </section>

      {review.escalated && isOpenPaymentReview(review.status) ? <EscalationBanner /> : null}

      {recordPayment ? (
        <div className="space-y-6">
          <PaymentInstructions
            advancePaise={advancePaise}
            upiId={upiId}
            beneficiaryName={held.beneficiaryName ?? review.beneficiaryName}
            paymentInstruction={held.paymentInstruction ?? review.paymentInstruction}
            qr={held.qrAvailable ? <ReservationQrImage reservationId={held.id} /> : <p className="text-sm text-muted-foreground">No QR code was stored on this reservation.</p>}
          />
          {held.paymentDeadline ? (
            <p className="text-sm text-muted-foreground">Payment deadline {formatMarketplaceTime(held.paymentDeadline)}. If it has passed, the server decides expiry.</p>
          ) : null}
          {gate.data?.activityAllowed === true ? (
            <UpiPaymentForm
              reservationId={held.id}
              status={review.status}
              latestAttemptId={latest?.id ?? null}
              advancePaise={advancePaise}
              defaultPaidToUpi={upiId ?? ""}
              rejectionReason={review.status === "payment_rejected" ? latest?.rejectionReason ?? null : null}
            />
          ) : null}
          {gate.isSuccess && gate.data.activityAllowed === false ? (
            <div className="space-y-2">
              <p className="text-sm">A new payment cannot be recorded.</p>
              <RestrictionList restrictions={gate.data.restrictions} />
              <p className="text-sm text-muted-foreground">An open review can still be checked. Ready, handover, balance, and cancellation stay available.</p>
            </div>
          ) : null}
        </div>
      ) : null}

      {held.paymentMethod !== "upi" && (review.status === "awaiting_payment" || review.status === "reserved" || review.status === "payment_rejected") ? (
        <p className="text-sm">UPI payment details are only accepted for a UPI reservation.</p>
      ) : null}

      {review.status === "payment_rejected" && !recordPayment ? (
        <p className="text-sm">The payment deadline has passed. A new payment cannot be recorded. The server decides whether the reservation expires.</p>
      ) : null}

      {latest?.reviewState === "duplicate_payment" ? (
        <p className="text-sm">This is a duplicate payment. The fulfilment was not replaced.</p>
      ) : null}
      {review.status === "payment_under_review" ? (
        <p className="text-sm">Check this payment in your bank or UPI app. Recording it did not confirm that the money arrived.</p>
      ) : null}

      {review.status === "payment_mismatch" ? (
        <p className="text-sm">The reported amount is not the advance. Reject this attempt before another payment can be recorded.</p>
      ) : null}

      {review.status === "reconciliation_required" ? (
        <div className="space-y-3">
          <p className="text-sm">This stays open because the destination account is wrong, a second credit was recorded, or an approval was corrected.</p>
          <ReconciliationList review={review} />
        </div>
      ) : null}

      {review.status === "payment_verified" ? (
        <p className="text-sm">You verified this payment. The reservation is confirmed. It is not picked up. Mark it ready, then collect the balance at the counter. Stock does not change until handover.</p>
      ) : null}

      {latest ? (
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">Expected advance</dt>
            <dd className="text-base font-semibold">{formatPaise(review.expectedPaise)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Amount reported</dt>
            <dd className="text-base font-semibold">{review.reportedPaise === null ? "Not recorded" : formatPaise(review.reportedPaise)}</dd>
          </div>
        </dl>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="space-y-1">
          {warnings.map((warning) => (
            <li key={warning.id} className="text-sm text-warning">● {warning.message}</li>
          ))}
        </ul>
      ) : null}

      {bankStatusLabel(review.lastBankStatus) ? (
        <p className="text-sm">Last bank check: {bankStatusLabel(review.lastBankStatus)}</p>
      ) : null}

      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}

      <div className="flex flex-wrap gap-2">
        {actions.bank ? (
          <Button type="button" disabled={pending || creditedReason !== null} onClick={() => setConfirming("credited")}>
            Credited
          </Button>
        ) : null}
        {actions.bank ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => void submitBank("pending")}>
            Pending
          </Button>
        ) : null}
        {actions.bank ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirming("failed")}>
            Failed
          </Button>
        ) : null}
        {actions.reject ? (
          <Button type="button" variant="destructive" disabled={pending} onClick={() => setRejecting(true)}>
            Reject
          </Button>
        ) : null}
        {actions.ready ? (
          <Button type="button" disabled={pending} onClick={() => void runFulfilment(() => markReservationReady(reservationId), "Marked ready for pickup.")}>
            Mark ready
          </Button>
        ) : null}
        {actions.correct ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => setCorrecting(true)}>
            Correct approval
          </Button>
        ) : null}
      </div>
      {actions.bank && creditedReason ? <p className="text-sm text-muted-foreground">{creditedReason}</p> : null}
      {actions.bank ? (
        <p className="text-sm text-muted-foreground">Look at your bank or UPI app first. Loading the screenshot does not verify the payment.</p>
      ) : null}

      {review.attempts.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Attempts</h2>
          <div className="space-y-3">
            {review.attempts.map((attempt) => (
              <AttemptCard key={attempt.id} attempt={attempt} />
            ))}
          </div>
        </section>
      ) : null}

      {showsInternalNotes(review.status) ? (
        <section className="max-w-xl space-y-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Internal notes</h2>
            <p className="text-sm text-muted-foreground">Only for this gym. Not shown to the member. Notes are not edited or deleted.</p>
          </div>
          {review.notes.length === 0 ? <p className="text-sm text-muted-foreground">No internal notes.</p> : null}
          <ul className="space-y-2">
            {review.notes.map((note) => (
              <li key={note.id} className="text-sm">
                <p>{note.note}</p>
                <p className="text-muted-foreground">{formatMarketplaceTime(note.createdAt)}</p>
              </li>
            ))}
          </ul>
          <NoteForm reservationId={reservationId} onSaved={refresh} />
        </section>
      ) : null}

      <ConfirmBank
        status={confirming}
        pending={pending}
        onOpenChange={(open) => {
          if (!open) {
            setConfirming(null);
          }
        }}
        onConfirm={(status) => void submitBank(status)}
      />
      <ReasonDialog
        open={rejecting}
        title="Reject payment"
        description="The proof and the attempt stay. Another payment can be recorded only after this rejection, and only while the deadline is still open."
        onOpenChange={setRejecting}
        onConfirm={async (reason) => {
          await rejectManualUpiPayment(reservationId, reason);
          setRejecting(false);
          toast.add({ title: "Payment rejected. The proof is still on the attempt.", type: "success" });
          await refresh();
        }}
      />
      <CorrectionDialog
        open={correcting}
        onOpenChange={setCorrecting}
        onConfirm={async (reason, paidToUpi) => {
          const body = correctionRequest(reason, paidToUpi);
          if ("error" in body) {
            throw new Error(body.error);
          }
          await correctManualUpiPayment(reservationId, body);
          setCorrecting(false);
          toast.add({ title: "Correction recorded. The approved payment was not deleted.", type: "success" });
          await refresh();
        }}
      />
    </div>
  );
}

function EscalationBanner() {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
      <p className="font-medium">Verification deadline passed</p>
      <p className="text-muted-foreground">
        Nobody verified this payment before the deadline. The proof is still here. This does not mean the payment was received. Do not approve it unless you have seen the credit in your bank or UPI app and the credited checks pass.
      </p>
    </div>
  );
}

function ReconciliationList({ review }: { review: PaymentVerification }) {
  if (review.reconciliations.length === 0) {
    return <p className="text-sm text-muted-foreground">No reconciliation rows yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {review.reconciliations.map((row) => (
        <li key={row.id} className="text-sm">
          <p>{reconciliationKindCopy(row.kind)}</p>
          <p className="text-muted-foreground">
            Expected {row.expectedUpi} · Paid to {row.paidToUpi} · {formatMarketplaceTime(row.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function AttemptCard({ attempt }: { attempt: PaymentAttempt }) {
  const bank = bankStatusLabel(attempt.lastBankStatus);
  return (
    <article className="space-y-2 rounded-xl border border-border p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">Attempt {attempt.attemptNumber}</h3>
        <p>{reviewStateLabel(attempt.reviewState)}</p>
      </div>
      <p>Amount {attempt.amountPaise === null ? "Not recorded" : formatPaise(attempt.amountPaise)}</p>
      <p>{attempt.utr ? `UTR ${attempt.utr}` : "No UTR"}</p>
      {attempt.paidAt ? <p>Paid at {formatMarketplaceTime(attempt.paidAt)}</p> : null}
      {attempt.payerUpi ? <p>From {attempt.payerUpi}</p> : null}
      {attempt.paidToUpi ? <p>To {attempt.paidToUpi}</p> : null}
      {attempt.comment ? <p>{attempt.comment}</p> : null}
      {attempt.rejectionReason ? <p>Rejected: {attempt.rejectionReason}</p> : null}
      {bank ? <p>Bank check: {bank}</p> : null}
      {attempt.duplicateUtr ? <p className="text-warning">● This UTR is already on another payment.</p> : null}
      {attempt.duplicateScreenshot ? <p className="text-warning">● This screenshot matches another payment.</p> : null}
      <p className="text-muted-foreground">{formatMarketplaceTime(attempt.createdAt)}</p>
      {attempt.screenshotAvailable ? (
        <div className="space-y-2">
          <p>{PAYMENT_PROOF_PURPOSE}</p>
          <PaymentScreenshot attemptId={attempt.id} />
        </div>
      ) : null}
    </article>
  );
}

function PaymentScreenshot({ attemptId }: { attemptId: string }) {
  return (
    <PrivateBlobImage
      queryKey={queryKeys.paymentProof(attemptId)}
      queryFn={() => getPaymentProof(attemptId)}
      alt="Payment screenshot"
      missingMessage="Payment screenshot was not found"
    />
  );
}

function NoteForm({ reservationId, onSaved }: { reservationId: string; onSaved: () => Promise<void> }) {
  const form = useForm<{ note: string }>({
    resolver: zodResolver(paymentNoteSchema),
    defaultValues: { note: "" },
  });
  const errors = form.formState.errors;
  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await addPaymentNote(reservationId, values.note.trim());
          form.reset({ note: "" });
          await onSaved();
        } catch (error) {
          const message = error instanceof Error && error.message ? error.message : "Something went wrong.";
          form.setError("root", { message });
        }
      })}
    >
      {errors.root ? <p className="text-sm text-destructive" role="alert">{errors.root.message}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="payment-note">Add a note</Label>
        <Textarea id="payment-note" maxLength={500} {...form.register("note")} />
        {errors.note ? <p className="text-sm text-destructive">{errors.note.message}</p> : null}
      </div>
      <Button type="submit" variant="outline" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving" : "Add note"}
      </Button>
    </form>
  );
}

function ConfirmBank({
  status,
  pending,
  onOpenChange,
  onConfirm,
}: {
  status: BankStatus | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (status: BankStatus) => void;
}) {
  const failed = status === "failed";
  return (
    <Dialog open={status === "credited" || status === "failed"} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{failed ? "Mark the payment failed" : "Confirm the bank credit"}</DialogTitle>
          <DialogDescription>
            {failed
              ? "Use this only if your bank or UPI app shows the payment failed. The attempt is rejected and the proof stays. This does not approve the payment."
              : "Confirm this only if your bank or UPI app shows the credit. The screenshot is not proof that the money arrived. This confirms the reservation. It does not mark it picked up."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button>
          <Button type="button" disabled={pending || status === null} onClick={() => status ? onConfirm(status) : undefined}>
            {pending ? "Saving" : failed ? "Mark failed" : "I saw the credit"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CorrectionDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string, paidToUpi: string) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Correct this approval</DialogTitle>
          <DialogDescription>
            Use this after you approved the wrong transfer. It records a mistaken approval and does not delete the approved payment.
          </DialogDescription>
        </DialogHeader>
        {open ? <CorrectionForm onCancel={() => onOpenChange(false)} onConfirm={onConfirm} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CorrectionForm({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: (reason: string, paidToUpi: string) => Promise<void>;
}) {
  const form = useForm<{ reason: string; paidToUpi: string }>({
    resolver: zodResolver(correctionSchema),
    defaultValues: { reason: "", paidToUpi: "" },
  });
  const errors = form.formState.errors;
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await onConfirm(values.reason, values.paidToUpi);
          form.reset({ reason: "", paidToUpi: "" });
        } catch (error) {
          const message = error instanceof Error && error.message ? error.message : "Something went wrong.";
          form.setError("root", { message });
        }
      })}
    >
      {errors.root ? <p className="text-sm text-destructive" role="alert">{errors.root.message}</p> : null}
      <FormField id="correct-upi" label="UPI ID the member paid (optional)" autoComplete="off" error={errors.paidToUpi?.message} {...form.register("paidToUpi")} />
      <div className="space-y-2">
        <Label htmlFor="correct-reason">Reason</Label>
        <Textarea id="correct-reason" maxLength={500} {...form.register("reason")} />
        {errors.reason ? <p className="text-sm text-destructive">{errors.reason.message}</p> : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={form.formState.isSubmitting}>Cancel</Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving" : "Record correction"}</Button>
      </DialogFooter>
    </form>
  );
}
