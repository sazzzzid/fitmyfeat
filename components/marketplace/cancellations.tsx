"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { marketplaceCancellationPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getGymMarketplaceReservations } from "@/lib/api/marketplace";
import { createCancellation, getCancellations } from "@/lib/api/marketplace-support";
import { queryKeys } from "@/lib/api/query-keys";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import {
  CANCELLATION_REASONS,
  NO_REFUND_NEEDED,
  cancellationReasonLabel,
  cancellationStatusLabel,
  noRefundNeeded,
} from "@/lib/marketplace/support";
import type { CancellationStatus, MarketplaceCancellation } from "@/types/marketplace-support";

const STATUSES: CancellationStatus[] = ["requested", "in_review", "approved", "rejected"];

export function Cancellations() {
  const [status, setStatus] = useState("");
  const list = useQuery({
    queryKey: queryKeys.cancellations(status),
    queryFn: () => getCancellations(status),
  });

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">Recording a cancellation does not cancel the reservation. Approval does that later, and it does not mark money as refunded.</p>
      <NewCancellation />
      <ChoiceSelect
        id="cancel-filter"
        label="Status"
        value={status.length > 0 ? status : "all"}
        items={[{ value: "all", label: "All statuses" }, ...STATUSES.map((item) => ({ value: item, label: cancellationStatusLabel(item) }))]}
        onChange={(value) => setStatus(value === "all" ? "" : value)}
      />
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.cancellations.length === 0 ? <EmptyBlock title="No cancellations." /> : null}
      <ul className="space-y-3">
        {list.data?.cancellations.map((item) => (
          <li key={item.id}>
            <CancellationRow item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewCancellation() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reservationId, setReservationId] = useState("");
  const [reason, setReason] = useState<string>("member_changed_mind");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const reservations = useQuery({
    queryKey: queryKeys.gymMarketplaceReservations,
    queryFn: getGymMarketplaceReservations,
    enabled: open,
  });

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>New cancellation</Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setReservationId("");
            setReason("member_changed_mind");
            setNote("");
            setMessage(null);
          }
        }}
      >
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New cancellation</DialogTitle>
          </DialogHeader>
          {open ? (
            <form
              className="grid gap-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (reservationId.length === 0) {
                  setMessage("Choose a reservation.");
                  return;
                }
                setPending(true);
                setMessage(null);
                const text = note.trim();
                void createCancellation({ reservationId, reason, ...(text.length > 0 ? { note: text } : {}) })
                  .then(async () => {
                    toast.add({ title: "Cancellation requested. The reservation is still open.", type: "success" });
                    setReservationId("");
                    setReason("member_changed_mind");
                    setNote("");
                    setOpen(false);
                    await queryClient.invalidateQueries({ queryKey: ["gym-marketplace", "cancellations"] });
                  })
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setPending(false));
              }}
            >
              {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
              {reservations.isError ? <ErrorBlock message={getErrorMessage(reservations.error)} onRetry={() => void reservations.refetch()} /> : null}
              <ChoiceSelect
                id="cancel-reservation"
                label="Reservation"
                value={reservationId}
                items={(reservations.data?.reservations ?? []).map((reservation) => ({
                  value: reservation.id,
                  label: reservation.reservationNumber ?? reservation.id,
                }))}
                placeholder="Choose a reservation"
                onChange={setReservationId}
              />
              <ChoiceSelect id="cancel-reason" label="Reason" value={reason} items={CANCELLATION_REASONS} onChange={setReason} />
              <div className="space-y-2">
                <Label htmlFor="cancel-note">Note (optional)</Label>
                <Textarea id="cancel-note" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
              <Button type="submit" disabled={pending}>{pending ? "Saving" : "Record cancellation"}</Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CancellationRow({ item }: { item: MarketplaceCancellation }) {
  return (
    <article className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{item.requestNumber}</h2>
        <p className="text-sm">{cancellationStatusLabel(item.status)}</p>
      </div>
      <p className="text-sm">{cancellationReasonLabel(item.reason)}</p>
      <p className="text-sm text-muted-foreground">{formatMarketplaceTime(item.createdAt)}</p>
      {item.escalated ? <p className="text-sm">Open for 7 days. It was not closed automatically.</p> : null}
      {item.refund ? <p className="text-sm">Refund {item.refund.status.replaceAll("_", " ")}. Money is not marked refunded until the transfer is confirmed.</p> : null}
      {noRefundNeeded(item) ? <p className="text-sm">{NO_REFUND_NEEDED}</p> : null}
      <Link href={marketplaceCancellationPath(item.id)} className="text-sm text-primary-strong underline-offset-4 hover:underline">Open</Link>
    </article>
  );
}
