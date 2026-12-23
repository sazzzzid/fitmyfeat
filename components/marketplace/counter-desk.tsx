"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { CounterReceipt } from "@/components/marketplace/counter-receipt";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { memberContactText } from "@/features/members";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { ROUTES, marketplaceBranchStockPath } from "@/constants/routes";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { cancelGymMarketplaceReservation } from "@/lib/api/marketplace";
import {
  getCounter,
  getPickupReceipt,
  handoverPickup,
  recordBalanceAdjustment,
  recordBalancePayment,
  unreadyPickup,
} from "@/lib/api/marketplace-pickups";
import { getGymReservation, markReservationReady } from "@/lib/api/marketplace-reservations";
import { queryKeys } from "@/lib/api/query-keys";
import { inventoryKeys } from "@/features/marketplace/inventory";
import { formatPaise } from "@/lib/format";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import {
  adjustmentSchema,
  balancePaymentSchema,
  canCancelReservation,
  canMarkReady,
  canRecordBalance,
  COUNTER_METHODS,
  counterIdempotencyKey,
  counterKindLabel,
  counterMethodLabel,
  counterWarnings,
  idempotencyKeyError,
  membershipCounterLabel,
  toAdjustmentPaise,
  toBalancePayment,
  toHandoverRequest,
} from "@/lib/marketplace/counter";
import { reservationStatusLabel } from "@/lib/marketplace/reservation-flow";
import type { CounterCard, CounterMethod } from "@/types/marketplace-pickup";

const listeners = new Set<() => void>();
const storedKeys = new Map<string, string>();

function subscribeKeys(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emitKeys(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readOrCreateKey(storageKey: string, prefix: string): string {
  const cached = storedKeys.get(storageKey);
  if (cached) {
    return cached;
  }
  let existing: string | null = null;
  try {
    existing = sessionStorage.getItem(storageKey);
  } catch {
    existing = null;
  }
  const key = existing && idempotencyKeyError(existing) === null ? existing : counterIdempotencyKey(prefix);
  try {
    sessionStorage.setItem(storageKey, key);
  } catch {
    // The form keeps this key in memory for the attempt.
  }
  storedKeys.set(storageKey, key);
  return key;
}

function retireKey(storageKey: string): void {
  storedKeys.delete(storageKey);
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // The next payment still gets a new in-memory key.
  }
  emitKeys();
}

function useStoredKey(storageKey: string, prefix: string): string | null {
  return useSyncExternalStore(
    subscribeKeys,
    () => readOrCreateKey(storageKey, prefix),
    () => null,
  );
}

export function CounterDesk({ reservationId }: { reservationId: string }) {
  const queryClient = useQueryClient();
  const counter = useQuery({
    queryKey: queryKeys.counter(reservationId),
    queryFn: () => getCounter(reservationId),
    enabled: reservationId.length > 0,
  });
  const receipt = useQuery({
    queryKey: queryKeys.pickupReceipt(reservationId),
    queryFn: () => getPickupReceipt(reservationId),
    enabled: reservationId.length > 0 && (counter.data?.status === "picked_up" || counter.data?.status === "fulfilled"),
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [deskForm, setDeskForm] = useState<"adjustment" | "balance" | "handover" | null>(null);
  const [unreadying, setUnreadying] = useState(false);
  const [stockBlocked, setStockBlocked] = useState(false);
  const reservation = useQuery({
    queryKey: queryKeys.gymReservation(reservationId),
    queryFn: () => getGymReservation(reservationId),
    enabled: stockBlocked && reservationId.length > 0,
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["gym-marketplace", "pickups"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.counter(reservationId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.pickupReceipt(reservationId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymMarketplaceReservations });
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymReservation(reservationId) });
    await queryClient.invalidateQueries({ queryKey: inventoryKeys.inventory });
  }

  /** Overlapping actions on one reservation can fail with 409 against the newer state, so reload it first. */
  async function failed(error: unknown) {
    setMessage(getErrorMessage(error));
    if (isStatus(error, 409)) {
      await refresh();
    }
  }

  if (reservationId.length === 0) {
    return <EmptyBlock title="Reservation was not found" />;
  }
  if (counter.isPending) {
    return <LoadingBlock />;
  }
  if (counter.isError) {
    return <ErrorBlock message={getErrorMessage(counter.error)} onRetry={() => void counter.refetch()} />;
  }
  if (!counter.data) {
    return null;
  }

  const card = counter.data;
  const warnings = counterWarnings(card);
  const showReceipt = card.status === "picked_up" || card.status === "fulfilled";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href={ROUTES.ownerMarketplacePickups} className="text-primary-strong underline-offset-4 hover:underline">Counter queue</Link>
        <Link href={ROUTES.ownerMarketplaceReservations} className="text-primary-strong underline-offset-4 hover:underline">Reservations</Link>
      </div>
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{card.reservationNumber || card.reservationId}</h2>
          <p className="text-sm">{reservationStatusLabel(card.status)}</p>
        </div>
        <p className="text-sm">{card.memberName ?? "Member"} · {memberContactText(card.memberContact)}</p>
        <p className="text-sm">{card.productName ?? "Product"}{card.productSku ? ` · ${card.productSku}` : ""}{typeof card.quantity === "number" ? ` · Quantity ${card.quantity}` : ""}</p>
        <p className="text-sm">Membership {membershipCounterLabel(card.membershipStatus)}</p>
        <p className="text-sm">Pickup branch {card.branchName ?? "Not stored"}</p>
      </section>
      {warnings.length > 0 ? (
        <ul className="space-y-1">
          {warnings.map((warning) => (
            <li key={warning} className="text-sm text-warning">● {warning}</li>
          ))}
        </ul>
      ) : null}
      <dl className="grid max-w-xl gap-4 sm:grid-cols-3">
        <Money label="Product total" paise={card.totalPaise} />
        <Money label="Advance already received" paise={card.advancePaise} />
        <Money label="Balance still due" paise={card.balanceDuePaise} />
      </dl>
      <p className="text-sm text-muted-foreground">
        Balance recorded {formatPaise(card.balancePaidPaise)}. Still to collect {formatPaise(card.balanceOutstandingPaise)}.
        {card.adjustmentPaise !== 0 ? ` Adjustments ${formatPaise(card.adjustmentPaise)}.` : ""}
      </p>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {stockBlocked && canRecordBalance(card.status) ? (
        <div className="max-w-xl space-y-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
          <p className="font-medium">{card.branchName ?? "This branch"} does not have enough stock for this pickup. Nothing changed on the reservation.</p>
          <p className="text-muted-foreground">Fix it one of two ways:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Add stock to this branch in the{" "}
              <Link
                href={reservation.data ? marketplaceBranchStockPath(reservation.data.productId) : ROUTES.ownerMarketplaceInventory}
                className="text-primary-strong underline-offset-4 hover:underline"
              >
                branch stock editor
              </Link>
              , then hand over again.
            </li>
            <li>Send it back to confirmed with Not at the counter.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => { setStockBlocked(false); void refresh(); }}>I added stock</Button>
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setUnreadying(true)}>Not at the counter</Button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {canMarkReady(card.status) ? (
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              setPending(true);
              setMessage(null);
              void markReservationReady(reservationId)
                .then(async () => {
                  toast.add({ title: "Marked ready for pickup. Stock has not changed.", type: "success" });
                  await refresh();
                })
                .catch(failed)
                .finally(() => setPending(false));
            }}
          >
            Mark ready
          </Button>
        ) : null}
        {canRecordBalance(card.status) ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => setUnreadying(true)}>Not at the counter</Button>
        ) : null}
        {canCancelReservation(card.status) ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setPending(true);
              setMessage(null);
              void cancelGymMarketplaceReservation(reservationId)
                .then(async () => {
                  toast.add({ title: "Reservation cancelled. Recorded payments stay.", type: "success" });
                  await refresh();
                })
                .catch(failed)
                .finally(() => setPending(false));
            }}
          >
            Cancel reservation
          </Button>
        ) : null}
      </div>
      {canMarkReady(card.status) ? (
        <p className="text-sm text-muted-foreground">Mark ready does not collect money and does not change stock.</p>
      ) : null}
      {canRecordBalance(card.status) ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setDeskForm("adjustment")}>Adjust the balance</Button>
          <Button type="button" variant="outline" onClick={() => setDeskForm("balance")}>Record a payment</Button>
          <Button type="button" variant="outline" onClick={() => setDeskForm("handover")}>Hand over</Button>
        </div>
      ) : null}
      <Dialog open={deskForm !== null} onOpenChange={(open) => { if (!open) setDeskForm(null); }}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {deskForm === "adjustment" ? "Adjust the balance" : deskForm === "balance" ? "Record a payment" : "Hand over"}
            </DialogTitle>
          </DialogHeader>
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          {deskForm === "adjustment" ? (
            <AdjustmentForm
              reservationId={reservationId}
              onSaved={async () => {
                setDeskForm(null);
                await refresh();
              }}
              onError={setMessage}
              onConflict={refresh}
            />
          ) : null}
          {deskForm === "balance" ? (
            <BalanceForm
              reservationId={reservationId}
              onSaved={async () => {
                setDeskForm(null);
                await refresh();
              }}
              onError={setMessage}
              onConflict={refresh}
            />
          ) : null}
          {deskForm === "handover" ? (
            <HandoverForm
              reservationId={reservationId}
              ready={card.readyForHandover && !stockBlocked}
              nothingDue={card.balanceDuePaise === 0}
              onStockBlocked={() => {
                setStockBlocked(true);
                setDeskForm(null);
              }}
              onSaved={async () => {
                setDeskForm(null);
                await refresh();
              }}
              onError={setMessage}
              onConflict={refresh}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <PaymentRows card={card} />
      {showReceipt && receipt.isPending ? <LoadingBlock /> : null}
      {showReceipt && receipt.isError ? (
        <ErrorBlock
          message={isStatus(receipt.error, 404) ? "Reservation has not been picked up" : getErrorMessage(receipt.error)}
          onRetry={() => void receipt.refetch()}
        />
      ) : null}
      {receipt.data ? <CounterReceipt receipt={receipt.data} /> : null}
      <ReasonDialog
        open={unreadying}
        title="Product is not at the counter"
        description="This returns the reservation to payment verified. Stock does not change. Balance rows already recorded stay."
        onOpenChange={setUnreadying}
        onConfirm={async (reason) => {
          try {
            await unreadyPickup(reservationId, reason);
          } catch (error) {
            if (isStatus(error, 409)) {
              await refresh();
            }
            throw error;
          }
          setUnreadying(false);
          setStockBlocked(false);
          toast.add({ title: "Returned to payment verified. Stock has not changed.", type: "success" });
          await refresh();
        }}
      />
    </div>
  );
}

function Money({ label, paise }: { label: string; paise: number }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-base font-semibold">{formatPaise(paise)}</dd>
    </div>
  );
}

function PaymentRows({ card }: { card: CounterCard }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-2">
        <h2 className="text-base font-semibold">Payments</h2>
        {card.payments.length === 0 ? <p className="text-sm text-muted-foreground">No payments recorded.</p> : null}
        <ul className="space-y-2">
          {card.payments.map((payment) => (
            <li key={payment.id} className="text-sm">
              <p>{counterKindLabel(payment.kind)} · {counterMethodLabel(payment.method)} · {formatPaise(payment.amountPaise)}</p>
              {payment.note ? <p className="text-muted-foreground">{payment.note}</p> : null}
              <p className="text-muted-foreground">{formatMarketplaceTime(payment.createdAt)}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-semibold">Adjustments</h2>
        {card.adjustments.length === 0 ? <p className="text-sm text-muted-foreground">No adjustments.</p> : null}
        <ul className="space-y-2">
          {card.adjustments.map((row) => (
            <li key={row.id} className="text-sm">
              <p>{formatPaise(row.amountPaise)} · {row.reason}</p>
              <p className="text-muted-foreground">{formatMarketplaceTime(row.createdAt)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AdjustmentForm({
  reservationId,
  onSaved,
  onError,
  onConflict,
}: {
  reservationId: string;
  onSaved: () => Promise<void>;
  onError: (message: string | null) => void;
  onConflict: () => Promise<void>;
}) {
  const form = useForm<{ amountRupees: string; reason: string }>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { amountRupees: "", reason: "" },
  });
  const errors = form.formState.errors;
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        onError(null);
        try {
          await recordBalanceAdjustment(reservationId, {
            adjustmentPaise: toAdjustmentPaise(values.amountRupees),
            reason: values.reason.trim(),
          });
          form.reset({ amountRupees: "", reason: "" });
          toast.add({ title: "Balance adjusted.", type: "success" });
          await onSaved();
        } catch (error) {
          const message = error instanceof Error && error.message ? error.message : "Something went wrong.";
          onError(message);
          if (isStatus(error, 409)) {
            await onConflict();
          }
        }
      })}
    >
      <p className="text-sm text-muted-foreground">Record this before the last payment. A minus sign lowers the amount due. Payments already recorded cannot be edited or deleted.</p>
      <FormField id="adjust-amount" label="Adjustment (₹)" inputMode="decimal" autoComplete="off" error={errors.amountRupees?.message} {...form.register("amountRupees")} />
      <div className="space-y-2">
        <Label htmlFor="adjust-reason">Reason</Label>
        <Textarea id="adjust-reason" maxLength={500} {...form.register("reason")} />
        {errors.reason ? <p className="text-sm text-destructive">{errors.reason.message}</p> : null}
      </div>
      <Button type="submit" variant="outline" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving" : "Record adjustment"}</Button>
    </form>
  );
}

function BalanceForm({
  reservationId,
  onSaved,
  onError,
  onConflict,
}: {
  reservationId: string;
  onSaved: () => Promise<void>;
  onError: (message: string | null) => void;
  onConflict: () => Promise<void>;
}) {
  const storageKey = `fitmyfeat.counter-balance.${reservationId}`;
  const idempotencyKey = useStoredKey(storageKey, "bal");
  const [method, setMethod] = useState<CounterMethod>("cash");
  const form = useForm<{ amountRupees: string; note: string }>({
    resolver: zodResolver(balancePaymentSchema),
    defaultValues: { amountRupees: "", note: "" },
  });
  const errors = form.formState.errors;
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        if (!idempotencyKey) {
          onError("The submission key is not valid. Reload this form.");
          return;
        }
        onError(null);
        try {
          await recordBalancePayment(reservationId, toBalancePayment({ ...values, method }, idempotencyKey));
          retireKey(storageKey);
          setMethod("cash");
          form.reset({ amountRupees: "", note: "" });
          toast.add({ title: "Balance payment recorded.", type: "success" });
          await onSaved();
        } catch (error) {
          const message = error instanceof Error && error.message ? error.message : "Something went wrong.";
          onError(message);
          if (isStatus(error, 409)) {
            await onConflict();
          }
        }
      })}
    >
      <p className="text-sm text-muted-foreground">Each method is its own payment. Cash and UPI against the same balance are two payments. This payment cannot be edited or deleted.</p>
      <FormField id="balance-amount" label="Amount (₹)" inputMode="decimal" autoComplete="off" error={errors.amountRupees?.message} {...form.register("amountRupees")} />
      <ChoiceSelect
        id="balance-method"
        label="Method"
        value={method}
        items={COUNTER_METHODS}
        onChange={(value) => setMethod(value === "upi" || value === "card" || value === "other" ? value : "cash")}
      />
      <div className="space-y-2">
        <Label htmlFor="balance-note">Note (optional)</Label>
        <Textarea id="balance-note" maxLength={500} {...form.register("note")} />
        {errors.note ? <p className="text-sm text-destructive">{errors.note.message}</p> : null}
      </div>
      <Button type="submit" disabled={form.formState.isSubmitting || !idempotencyKey}>{form.formState.isSubmitting ? "Saving" : "Record payment"}</Button>
    </form>
  );
}

function HandoverForm({
  reservationId,
  ready,
  nothingDue,
  onStockBlocked,
  onSaved,
  onError,
  onConflict,
}: {
  reservationId: string;
  ready: boolean;
  nothingDue: boolean;
  onStockBlocked: () => void;
  onSaved: () => Promise<void>;
  onError: (message: string | null) => void;
  onConflict: () => Promise<void>;
}) {
  const idempotencyKey = useStoredKey(`fitmyfeat.counter-handover.${reservationId}`, "hnd");
  const [memberConfirmed, setMemberConfirmed] = useState(true);
  const [collectorName, setCollectorName] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!idempotencyKey) {
          setLocalError("The submission key is not valid. Reload this form.");
          return;
        }
        const body = toHandoverRequest({ memberConfirmed, collectorName, confirmed, idempotencyKey });
        if ("error" in body) {
          setLocalError(body.error);
          return;
        }
        setPending(true);
        setLocalError(null);
        onError(null);
        void handoverPickup(reservationId, body)
          .then(async () => {
            toast.add({ title: "Handed over. Branch and product stock were reduced once.", type: "success" });
            await onSaved();
          })
          .catch(async (error: unknown) => {
            const message = getErrorMessage(error);
            if (message === API_MESSAGES.productNotForPickup) {
              onStockBlocked();
            }
            onError(message);
            if (isStatus(error, 409)) {
              await onConflict();
            }
          })
          .finally(() => setPending(false));
      }}
    >
      <p className="text-sm text-muted-foreground">
        {nothingDue
          ? "Nothing more is due. Hand over only after you confirm the product is leaving the counter."
          : "Hand over only when the balance recorded equals the balance due. Stock decreases once, when this succeeds."}
      </p>
      {localError ? <p className="text-sm text-destructive" role="alert">{localError}</p> : null}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Who is collecting</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name={`collector-${reservationId}`} checked={memberConfirmed} onChange={() => setMemberConfirmed(true)} />
          Member
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name={`collector-${reservationId}`} checked={!memberConfirmed} onChange={() => setMemberConfirmed(false)} />
          Someone else
        </label>
      </fieldset>
      {!memberConfirmed ? (
        <FormField id="collector-name" label="Collector name" autoComplete="off" value={collectorName} onChange={(event) => setCollectorName(event.target.value)} />
      ) : null}
      <Label className="items-start font-normal">
        <Checkbox checked={confirmed} onCheckedChange={(checked) => setConfirmed(checked === true)} />
        <span>I am handing this product over.</span>
      </Label>
      {!ready ? <p className="text-sm text-muted-foreground">Hand over stays off until the recorded balance matches the amount due, or the product is no longer in stock.</p> : null}
      <Button type="submit" disabled={!ready || !confirmed || pending || !idempotencyKey || (!memberConfirmed && collectorName.trim().length === 0)}>
        {pending ? "Saving" : "Hand over"}
      </Button>
    </form>
  );
}
