"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { optimizeImage } from "@/lib/images/optimize";
import { submitManualUpiPayment } from "@/features/marketplace/payments/api/payments.fetchers";
import { marketplacePaymentKeys } from "@/features/marketplace/payments/api/payments.keys";
import { reservationKeys } from "@/features/marketplace/reservations";
import { formatRupees } from "@/lib/format";
import { PAYMENT_PROOF_PURPOSE } from "@/features/marketplace/shared";
import {
  datetimeLocalValue,
  defaultAmountRupees,
  expiredProofNotice,
  paymentIdempotencyKey,
  paymentKeyAnchor,
  paymentRecordedNotice,
  readScreenshotError,
  readStoredPaymentKey,
  resolvePaymentKey,
  toManualUpiSubmission,
  upiPaymentSchema,
  writeStoredPaymentKey,
  type UpiPaymentValues,
} from "@/features/marketplace/payments/lib/manual-upi";

const paymentKeys = new Map<string, string>();

function clientPaymentKey(reservationId: string, anchor: string): string {
  const cacheId = `${reservationId}:${anchor}`;
  const cached = paymentKeys.get(cacheId);
  if (cached) {
    return cached;
  }
  const next = resolvePaymentKey(readStoredPaymentKey(reservationId), anchor, paymentIdempotencyKey);
  writeStoredPaymentKey(reservationId, next);
  paymentKeys.set(cacheId, next.key);
  return next.key;
}

function subscribePaymentKey(): () => void {
  return () => {};
}

function usePaymentIdempotencyKey(reservationId: string, anchor: string): string | null {
  return useSyncExternalStore(
    subscribePaymentKey,
    () => clientPaymentKey(reservationId, anchor),
    () => null,
  );
}

export function UpiPaymentForm({
  reservationId,
  status,
  latestAttemptId,
  advanceAmount,
  defaultPaidToUpi,
  rejectionReason,
}: {
  reservationId: string;
  status: string;
  latestAttemptId: string | null;
  advanceAmount: number;
  defaultPaidToUpi: string;
  rejectionReason: string | null;
}) {
  const queryClient = useQueryClient();
  const anchor = paymentKeyAnchor(status, latestAttemptId);
  const idempotencyKey = usePaymentIdempotencyKey(reservationId, anchor);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const form = useForm<UpiPaymentValues>({
    resolver: zodResolver(upiPaymentSchema),
    defaultValues: {
      amountRupees: defaultAmountRupees(advanceAmount),
      paidAtLocal: datetimeLocalValue(new Date()),
      payerUpi: "",
      paidToUpi: defaultPaidToUpi,
      utr: "",
      comment: "",
    },
  });
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting;

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        if (!idempotencyKey) {
          form.setError("root", { message: "The submission key is not valid. Reload this form." });
          return;
        }
        try {
          const body = toManualUpiSubmission(values, idempotencyKey);
          const saved = await submitManualUpiPayment(reservationId, body, file ?? undefined);
          const latest = saved.attempts[saved.attempts.length - 1] ?? null;
          toast.add({ title: paymentRecordedNotice({ status: saved.status, reviewState: latest?.reviewState ?? saved.reviewState }), type: "success" });
          await queryClient.invalidateQueries({ queryKey: marketplacePaymentKeys.paymentVerification(reservationId) });
          await queryClient.invalidateQueries({ queryKey: marketplacePaymentKeys.paymentVerifications });
          await queryClient.invalidateQueries({ queryKey: reservationKeys.gymMarketplaceReservations });
          await queryClient.invalidateQueries({ queryKey: reservationKeys.gymReservation(reservationId) });
        } catch (error) {
          const message = error instanceof Error && error.message ? error.message : "Something went wrong.";
          form.setError("root", { message: expiredProofNotice(message) ?? message });
        }
      })}
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Record what the member paid</h2>
        <p className="text-sm text-muted-foreground">
          This does not confirm the transfer. Check your bank or UPI app before you verify it. Advance on this reservation: {formatRupees(advanceAmount)}.
        </p>
      </div>
      {status === "payment_rejected" ? (
        <p className="text-sm">
          {rejectionReason ? `Rejected: ${rejectionReason}` : "The last attempt was rejected."} A corrected submission is a new attempt. The old one stays.
        </p>
      ) : null}
      {errors.root ? <p className="text-sm text-destructive" role="alert">{errors.root.message}</p> : null}
      <FormField id="upi-amount" label="Amount the member paid (₹)" inputMode="decimal" autoComplete="off" error={errors.amountRupees?.message} {...form.register("amountRupees")} />
      <FormField id="upi-paid-at" label="Paid at" type="datetime-local" error={errors.paidAtLocal?.message} {...form.register("paidAtLocal")} />
      <FormField id="upi-payer" label="Member's UPI ID" autoComplete="off" error={errors.payerUpi?.message} {...form.register("payerUpi")} />
      <FormField id="upi-paid-to" label="UPI ID the member paid" autoComplete="off" error={errors.paidToUpi?.message} {...form.register("paidToUpi")} />
      <p className="text-sm text-muted-foreground">Prefilled with the account on this reservation. Change it if the member paid a different one.</p>
      <FormField id="upi-utr" label="UTR (optional)" autoComplete="off" error={errors.utr?.message} {...form.register("utr")} />
      <p className="text-sm text-muted-foreground">Leave this blank if the UPI app did not show one.</p>
      <div className="space-y-2">
        <Label htmlFor="upi-comment">Comment (optional)</Label>
        <Textarea id="upi-comment" maxLength={500} {...form.register("comment")} />
        {errors.comment ? <p className="text-sm text-destructive">{errors.comment.message}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="upi-screenshot">Screenshot (optional)</Label>
        <input
          id="upi-screenshot"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="block text-sm"
          onChange={(event) => {
            const next = event.target.files?.[0];
            if (!next) {
              setFile(null);
              setFileError(null);
              return;
            }
            const input = event.target;
            void optimizeImage(next, "screenshot").then(async (optimized) => {
              const problem = await readScreenshotError(optimized);
              if (problem) {
                input.value = "";
                setFile(null);
                setFileError(problem);
                return;
              }
              setFileError(null);
              setFile(optimized);
            });
          }}
        />
        <p className="text-sm">{PAYMENT_PROOF_PURPOSE}</p>
        <p className="text-sm text-muted-foreground">JPG, PNG, or WebP up to 5 MB.</p>
        {fileError ? <p className="text-sm text-destructive" role="alert">{fileError}</p> : null}
      </div>
      <Button type="submit" disabled={submitting || !idempotencyKey}>
        {submitting ? "Saving" : "Record payment"}
      </Button>
    </form>
  );
}
