"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  emptyPayment,
  membershipPaymentSchema,
  toPaymentRequest,
  type MembershipPaymentValues,
} from "@/components/owner/membership-payment-schema";
import { MembershipPaymentFields } from "@/components/owner/membership-payment-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getMembershipProducts } from "@/lib/api/membership-products";
import {
  downgradeMembership,
  extendMembership,
  requestMembershipCancellation,
  upgradeMembership,
} from "@/lib/api/membership-records";
import { renewMembership } from "@/lib/api/members";
import { getMemberProfile } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatPlanEnd, formatRupees } from "@/lib/format";

export type MembershipChangeMode = "renew" | "upgrade" | "downgrade" | "extend" | "cancel";

const TITLE: Record<MembershipChangeMode, string> = {
  renew: "Renew",
  upgrade: "Upgrade",
  downgrade: "Downgrade",
  extend: "Extend",
  cancel: "Request cancellation",
};

export function MembershipChangeDialog({
  mode,
  memberId,
  memberName,
  open,
  onOpenChange,
}: {
  mode: MembershipChangeMode;
  memberId: string;
  memberName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const needsPlan = mode === "upgrade" || mode === "downgrade";
  const needsPayment = mode === "renew" || needsPlan;
  const profile = useQuery({
    queryKey: queryKeys.memberProfile(memberId),
    queryFn: () => getMemberProfile(memberId),
    enabled: open && needsPlan && memberId.length > 0,
  });
  const products = useQuery({
    queryKey: queryKeys.membershipProducts,
    queryFn: getMembershipProducts,
    enabled: open && needsPlan,
  });
  const snapshot = profile.data?.membership?.price ?? null;
  const choices = (products.data?.products ?? []).filter((product) => {
    if (!product.isActive || snapshot === null) {
      return product.isActive;
    }
    return mode === "upgrade" ? product.price >= snapshot : product.price <= snapshot;
  });
  const [productId, setProductId] = useState("");
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const selected = choices.find((product) => product.id === productId) ?? null;
  const form = useForm<MembershipPaymentValues>({
    resolver: zodResolver(membershipPaymentSchema),
    defaultValues: emptyPayment(""),
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["memberships"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.members });
  }

  async function savePayment(values: MembershipPaymentValues) {
    const payment = toPaymentRequest(values);
    if (mode === "renew") {
      await renewMembership(memberId, payment);
      return "Membership renewed.";
    }
    if (!selected) {
      setError("Membership product was not found");
      return null;
    }
    const body = { ...payment, productId: selected.id };
    if (mode === "upgrade") {
      await upgradeMembership(memberId, body);
      return "Membership upgraded.";
    }
    await downgradeMembership(memberId, body);
    return "Membership downgraded.";
  }

  async function saveOther() {
    if (mode === "extend") {
      const count = Number(days);
      if (!Number.isInteger(count) || count < 1 || count > 90) {
        setError("Membership values are not valid");
        return;
      }
      const result = await extendMembership(memberId, count);
      await refresh();
      toast.add({ title: `Extended to ${formatPlanEnd(result.currentPeriodEnd)}.`, type: "success" });
      onOpenChange(false);
      return;
    }
    if (reason.length < 1 || reason.length > 500 || !/[^ \t\r\n]/.test(reason)) {
      setError("Membership values are not valid");
      return;
    }
    await requestMembershipCancellation(memberId, reason);
    await refresh();
    toast.add({ title: "Cancellation requested.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{TITLE[mode]}</DialogTitle>
          <DialogDescription>
            {memberName}. {needsPlan ? "The new price is compared with the price stored on this membership." : "This does not add a second membership."}
          </DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        {needsPlan ? (
          <div className="space-y-2">
            <Label id="change-plan-label">Plan</Label>
            <Select items={choices.map((product) => ({ value: product.id, label: `${product.name} · ${formatRupees(product.price)}` }))} value={productId} onValueChange={(value) => setProductId(typeof value === "string" ? value : "")}>
              <SelectTrigger className="h-9 w-full" aria-labelledby="change-plan-label">
                <SelectValue placeholder="Choose a plan" />
              </SelectTrigger>
              <SelectContent>
                {choices.map((product) => (
                  <SelectItem key={product.id} value={product.id}>{product.name} · {formatRupees(product.price)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {snapshot !== null ? <p className="text-xs text-muted-foreground">Current membership price {formatRupees(snapshot)}</p> : null}
          </div>
        ) : null}
        {needsPayment ? (
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit(async (values) => {
              setPending(true);
              setError(null);
              try {
                const title = await savePayment(values);
                if (!title) {
                  return;
                }
                await refresh();
                await queryClient.invalidateQueries({ queryKey: queryKeys.gymFinance });
                toast.add({ title, type: "success" });
                onOpenChange(false);
              } catch (saveError) {
                setError(getErrorMessage(saveError));
              } finally {
                setPending(false);
              }
            })}
          >
            <MembershipPaymentFields register={form.register} control={form.control} errors={form.formState.errors} listPrice={selected?.price ?? snapshot} />
            <Button type="submit" disabled={pending}>{pending ? "Saving" : TITLE[mode]}</Button>
          </form>
        ) : (
          <div className="space-y-4">
            {mode === "extend" ? (
              <div className="space-y-2">
                <Label htmlFor="extend-days">Days</Label>
                <input id="extend-days" inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value)} className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" />
                <p className="text-xs text-muted-foreground">1 to 90 days. No payment is recorded and the plan stays the same.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="cancel-reason">Reason</Label>
                <Textarea id="cancel-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
                <p className="text-xs text-muted-foreground">The membership stays until the request is approved.</p>
              </div>
            )}
            <Button
              type="button"
              disabled={pending}
              onClick={() => {
                setPending(true);
                setError(null);
                void saveOther()
                  .catch((saveError: unknown) => setError(getErrorMessage(saveError)))
                  .finally(() => setPending(false));
              }}
            >
              {pending ? "Saving" : TITLE[mode]}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
