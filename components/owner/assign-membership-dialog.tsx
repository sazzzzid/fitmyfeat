"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  emptyPayment,
  membershipPaymentSchema,
  toPaymentRequest,
  type MembershipPaymentValues,
} from "@/components/owner/membership-payment-schema";
import { isPlanActionBlocked, SUSPENDED_PLAN_HINT } from "@/components/owner/membership-actions";
import { LIST_PRICE_NOTE, MembershipPaymentFields } from "@/components/owner/membership-payment-fields";
import { ROUTES } from "@/constants/routes";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getMembershipProducts } from "@/lib/api/membership-products";
import { assignMembership, switchMembership } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDays, formatRupees, rupeeInput } from "@/lib/format";
import type { Member } from "@/types/member";

export type MembershipSaleMode = "assign" | "switch";

const DIALOG_CLASS = "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md";

function switchDescription(member: Member): string {
  const change =
    member.membership?.status === "frozen"
      ? "Unused days are dropped, and the pause is cleared. The new product starts today."
      : "Unused days are dropped. The new product starts today.";
  return `${change} ${LIST_PRICE_NOTE}`;
}

export function AssignMembershipDialog({
  mode,
  member,
  open,
  onOpenChange,
  onSaved,
}: {
  mode: MembershipSaleMode;
  member: Member | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className={DIALOG_CLASS}>
        {open && member ? (
          <AssignMembershipForm
            key={`${mode}:${member.id}`}
            mode={mode}
            member={member}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function AssignMembershipForm({
  mode,
  member,
  onClose,
  onSaved,
}: {
  mode: MembershipSaleMode;
  member: Member;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const [productId, setProductId] = useState("");
  const products = useQuery({
    queryKey: queryKeys.membershipProducts,
    queryFn: getMembershipProducts,
  });
  const form = useForm<MembershipPaymentValues>({
    resolver: zodResolver(membershipPaymentSchema),
    defaultValues: emptyPayment(),
    mode: "onChange",
  });
  const active = products.data?.products.filter((product) => product.isActive) ?? [];
  const selected = active.find((product) => product.id === productId) ?? null;
  const ready = productId.length > 0 && form.formState.isValid;
  const save = useMutation({
    mutationFn: (values: MembershipPaymentValues) => {
      const body = { productId, ...toPaymentRequest(values) };
      return mode === "switch" ? switchMembership(member.id, body) : assignMembership(member.id, body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.members });
      await queryClient.invalidateQueries({ queryKey: queryKeys.gymFinance });
      onSaved?.();
      toast.add({
        title: mode === "switch" ? "Membership switched." : "Membership assigned.",
        type: "success",
      });
      onClose();
    },
  });
  // A suspended account cannot get plan time. A stale row still shows the API's 409 message.
  const blocked = isPlanActionBlocked(member.accountStatus, mode);
  const submit = form.handleSubmit((values) => {
    if (!blocked) {
      save.mutate(values);
    }
  });

  function chooseProduct(id: string) {
    setProductId(id);
    const product = active.find((item) => item.id === id);
    if (product) {
      form.setValue("amountRupees", rupeeInput(product.price), {
        shouldValidate: form.formState.isSubmitted,
      });
    }
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {mode === "switch" ? "Switch membership?" : `Assign a membership to ${member.fullName}?`}
          {mode === "switch" ? (
            <span className="font-normal text-muted-foreground"> {member.fullName}</span>
          ) : null}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {mode === "switch"
            ? switchDescription(member)
            : `The membership starts today. ${LIST_PRICE_NOTE}`}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {products.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading products…</p>
      ) : products.isError ? (
        <p className="text-sm text-destructive" role="alert">{getErrorMessage(products.error)}</p>
      ) : active.length === 0 ? (
        <p className="text-sm">
          No active products yet.{" "}
          <Link href={ROUTES.ownerMembershipProducts} className="underline-offset-4 hover:underline">
            Create a membership product
          </Link>{" "}
          first.
        </p>
      ) : (
        <form id="membership-sale-form" className="space-y-5" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <Label id="assign-product-label">Product</Label>
            <Select
              items={active.map((product) => ({ value: product.id, label: product.name }))}
              value={productId}
              onValueChange={(value) => chooseProduct(value ?? "")}
            >
              <SelectTrigger className="h-9 w-full" aria-labelledby="assign-product-label">
                <SelectValue placeholder="Choose a product" />
              </SelectTrigger>
              <SelectContent>
                {active.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                    <span className="text-muted-foreground">
                      {" "}· {formatRupees(product.price)} · {formatDays(product.durationDays)}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <MembershipPaymentFields
            register={form.register}
            control={form.control}
            errors={form.formState.errors}
            listPrice={selected?.price ?? null}
          />
        </form>
      )}
      {blocked ? <p className="text-sm text-muted-foreground">{SUSPENDED_PLAN_HINT}</p> : null}
      {save.isError ? (
        <p className="text-sm text-destructive" role="alert">{getErrorMessage(save.error)}</p>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel type="button" disabled={save.isPending}>Cancel</AlertDialogCancel>
        {active.length > 0 ? (
          <Button
            type="submit"
            form="membership-sale-form"
            disabled={!ready || save.isPending || blocked}
          >
            {save.isPending
              ? mode === "switch" ? "Switching" : "Assigning"
              : mode === "switch" ? "Switch membership" : "Assign membership"}
          </Button>
        ) : null}
      </AlertDialogFooter>
    </>
  );
}
