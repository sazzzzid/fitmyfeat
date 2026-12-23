"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getGymReservation } from "@/lib/api/marketplace-reservations";
import { getCancellations, updateCancellationStatus, updateRefund, uploadRefundScreenshot } from "@/lib/api/marketplace-support";
import { queryKeys } from "@/lib/api/query-keys";
import { inventoryKeys } from "@/features/marketplace/inventory";
import { formatPaise, paiseToRupees } from "@/lib/format";
import { datetimeLocalValue } from "@/lib/marketplace/manual-upi";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import { reservationStatusLabel } from "@/lib/marketplace/reservation-flow";
import {
  NO_REFUND_NEEDED,
  canAttachRefundScreenshot,
  cancellationMoves,
  cancellationReasonLabel,
  cancellationStatusLabel,
  noRefundNeeded,
  reservationClosedForCancellation,
  nextRefundStatuses,
  readSupportImageError,
  REFUND_METHODS,
  refundStatusLabel,
  toRefundUpdate,
} from "@/lib/marketplace/support";

export function CancellationDetail({ cancellationId }: { cancellationId: string }) {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: queryKeys.cancellations(""),
    queryFn: () => getCancellations(""),
    enabled: cancellationId.length > 0,
  });
  const reservationId = list.data?.cancellations.find((row) => row.id === cancellationId)?.reservationId ?? "";
  const reservation = useQuery({
    queryKey: queryKeys.gymReservation(reservationId),
    queryFn: () => getGymReservation(reservationId),
    enabled: reservationId.length > 0,
  });
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["gym-marketplace", "cancellations"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymMarketplaceReservations });
    await queryClient.invalidateQueries({ queryKey: inventoryKeys.inventory });
    await queryClient.invalidateQueries({ queryKey: ["gym-marketplace", "reservation"] });
  }

  if (cancellationId.length === 0) {
    return <EmptyBlock title="Cancellation was not found" />;
  }
  if (list.isPending) {
    return <LoadingBlock />;
  }
  if (list.isError) {
    return <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} />;
  }
  const item = list.data?.cancellations.find((row) => row.id === cancellationId);
  if (!item) {
    return <EmptyBlock title="Cancellation was not found" />;
  }
  const reservationStatus = reservation.data?.status ?? null;
  const reservationClosed = reservationClosedForCancellation(reservationStatus);
  const moves = cancellationMoves(item.status, reservationStatus);
  const selected = moves.includes(status as (typeof moves)[number]) ? status : moves[0] || "";

  return (
    <div className="space-y-8">
      <Link href={ROUTES.ownerMarketplaceCancellations} className="text-sm text-primary-strong underline-offset-4 hover:underline">All cancellations</Link>
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{item.requestNumber}</h2>
          <p className="text-sm">{cancellationStatusLabel(item.status)}</p>
        </div>
        <p className="text-sm">{cancellationReasonLabel(item.reason)}</p>
        {item.note ? <p className="text-sm">{item.note}</p> : null}
        <p className="text-sm text-muted-foreground">
          Reservation {item.reservationId}
          {reservationStatus ? ` · ${reservationStatusLabel(reservationStatus)}` : ""}
        </p>
        {item.escalated ? <p className="text-sm">Open for 7 days. It was not closed automatically.</p> : null}
        <p className="text-sm text-muted-foreground">Approving cancels the reservation and releases the stock hold. It does not mark money as refunded.</p>
      </section>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {reservationClosed && reservationStatus && item.status !== "approved" && item.status !== "rejected" ? (
        <p className="text-sm">This reservation is {reservationStatusLabel(reservationStatus).toLowerCase()}, so it can no longer be cancelled. You can still reject this request.</p>
      ) : null}
      {moves.length > 0 ? (
        <form
          className="grid max-w-xl gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (selected === "rejected" && reason.trim().length < 1) {
              setMessage("Enter a reason of 1 to 500 characters.");
              return;
            }
            setPending(true);
            setMessage(null);
            void updateCancellationStatus(cancellationId, {
              status: selected,
              ...(reason.trim().length > 0 ? { reason: reason.trim() } : {}),
            })
              .then(async (next) => {
                if (selected === "approved") {
                  toast.add({
                    title: next.refund ? "Reservation cancelled. A refund is requested, not transferred." : `Reservation cancelled. ${NO_REFUND_NEEDED}`,
                    type: "success",
                  });
                } else {
                  toast.add({ title: "Cancellation updated.", type: "success" });
                }
                setReason("");
                await refresh();
              })
              .catch(async (error: unknown) => {
                setMessage(getErrorMessage(error));
                if (isStatus(error, 409)) {
                  setStatus("");
                  await refresh();
                }
              })
              .finally(() => setPending(false));
          }}
        >
          <ChoiceSelect
            id="cancellation-status"
            label="Next status"
            value={selected}
            items={moves.map((move) => ({ value: move, label: cancellationStatusLabel(move) }))}
            onChange={setStatus}
          />
          {selected === "rejected" ? (
            <div className="space-y-2">
              <Label htmlFor="cancellation-reason">Reason</Label>
              <Textarea id="cancellation-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
          ) : null}
          <Button type="submit" disabled={pending}>{pending ? "Saving" : "Update cancellation"}</Button>
        </form>
      ) : null}
      {noRefundNeeded(item) ? <p className="text-sm">{NO_REFUND_NEEDED}</p> : null}
      {item.refund ? (
        <RefundCard
          cancellationId={cancellationId}
          refund={item.refund}
          onError={setMessage}
          onSaved={refresh}
        />
      ) : null}
    </div>
  );
}

function RefundCard({
  cancellationId,
  refund,
  onError,
  onSaved,
}: {
  cancellationId: string;
  refund: NonNullable<import("@/types/marketplace-support").MarketplaceCancellation["refund"]>;
  onError: (message: string | null) => void;
  onSaved: () => Promise<void>;
}) {
  const moves = nextRefundStatuses(refund.status);
  const [status, setStatus] = useState(moves[0] ?? "");
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [amountRupees, setAmountRupees] = useState(paiseToRupees(refund.amountPaise));
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [refundedAt, setRefundedAt] = useState(datetimeLocalValue(new Date()));
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const selected = status || moves[0] || "";

  return (
    <section className="grid max-w-xl gap-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Refund</h2>
        <p className="text-sm">{refundStatusLabel(refund.status)}</p>
        <p className="text-sm">Advance received {formatPaise(refund.advancePaise)}</p>
        <p className="text-sm">Refundable total {formatPaise(refund.amountPaise)}</p>
        {refund.amountPaise > refund.advancePaise ? (
          <p className="text-sm text-muted-foreground">Includes {formatPaise(refund.amountPaise - refund.advancePaise)} of balance paid at the counter.</p>
        ) : null}
        {refund.refundedAt ? <p className="text-sm">Transferred {formatMarketplaceTime(refund.refundedAt)}</p> : null}
        {refund.status !== "refunded" ? <p className="text-sm text-muted-foreground">Nothing here marks the money as transferred until you confirm the transfer.</p> : null}
        {refund.screenshotAvailable ? <p className="text-sm">A screenshot is attached. It is not proof by itself.</p> : null}
      </div>
      {moves.length > 0 ? (
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = toRefundUpdate({
              status: selected,
              confirmTransfer,
              amountRupees,
              method,
              transactionReference: reference,
              refundedAtLocal: refundedAt,
              reason,
              note,
              maxPaise: refund.amountPaise,
            });
            if ("error" in body) {
              onError(body.error);
              return;
            }
            setPending(true);
            onError(null);
            void updateRefund(cancellationId, body)
              .then(async (next) => {
                if (next.refund?.status === "refunded") {
                  toast.add({ title: "Refund recorded.", type: "success" });
                }
                await onSaved();
              })
              .catch((error: unknown) => onError(getErrorMessage(error)))
              .finally(() => setPending(false));
          }}
        >
          <ChoiceSelect
            id="refund-status"
            label="Refund status"
            value={selected}
            items={moves.map((move) => ({ value: move, label: refundStatusLabel(move) }))}
            onChange={setStatus}
          />
          {selected === "rejected" || selected === "failed" ? (
            <div className="space-y-2">
              <Label htmlFor="refund-reason">Reason</Label>
              <Textarea id="refund-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
          ) : null}
          {selected === "refunded" ? (
            <>
              <FormField id="refund-amount" label="Amount transferred (₹)" inputMode="decimal" value={amountRupees} onChange={(event) => setAmountRupees(event.target.value)} />
              <p className="text-sm text-muted-foreground">At most {formatPaise(refund.amountPaise)}: the advance received plus balance paid at the counter.</p>
              <ChoiceSelect id="refund-method" label="Method" value={method} items={REFUND_METHODS} onChange={setMethod} />
              <FormField id="refund-reference" label="UPI reference" value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" />
              <FormField id="refund-when" label="Transferred at" type="datetime-local" value={refundedAt} onChange={(event) => setRefundedAt(event.target.value)} />
              <div className="space-y-2">
                <Label htmlFor="refund-note">Note (optional)</Label>
                <Textarea id="refund-note" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
              <Label className="items-start font-normal">
                <Checkbox checked={confirmTransfer} onCheckedChange={(checked) => setConfirmTransfer(checked === true)} />
                <span>I have already transferred this refund outside FitMyFeat.</span>
              </Label>
            </>
          ) : null}
          <Button type="submit" disabled={pending || (selected === "refunded" && !confirmTransfer)}>{pending ? "Saving" : "Update refund"}</Button>
        </form>
      ) : null}
      {canAttachRefundScreenshot(refund.status) ? (
        <div className="space-y-2">
          <Label htmlFor="refund-screenshot">Screenshot (optional)</Label>
          <input
            id="refund-screenshot"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="block text-sm"
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (!picked) {
                return;
              }
              void optimizeImage(picked, "screenshot").then(async (file) => {
                const problem = await readSupportImageError(file);
                if (problem) {
                  onError(problem);
                  return;
                }
                setPending(true);
                onError(null);
                void uploadRefundScreenshot(cancellationId, file)
                  .then(async () => onSaved())
                  .catch((error: unknown) => onError(getErrorMessage(error)))
                  .finally(() => setPending(false));
              });
            }}
          />
        </div>
      ) : null}
    </section>
  );
}
