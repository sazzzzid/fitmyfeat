"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { rupeeInput } from "@/lib/format";
import {
  emptyPayment,
  membershipPaymentSchema,
  toPaymentRequest,
  type MembershipPaymentValues,
} from "@/components/owner/membership-payment-schema";
import { LIST_PRICE_NOTE, MembershipPaymentFields } from "@/components/owner/membership-payment-fields";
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
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getMembershipProducts } from "@/lib/api/membership-products";
import {
  freezeMembership,
  leaveMember,
  renewMembership,
  restoreMember,
  unfreezeMembership,
} from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import type { Member, MembershipPayment } from "@/types/member";

export type MembershipConfirmAction = "renew" | "freeze" | "unfreeze" | "leave" | "restore";

const DIALOG_CLASS = "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md";

const COPY: Record<
  MembershipConfirmAction,
  { title: string; description: string; confirm: string; pending: string; toast: string }
> = {
  renew: {
    title: "Renew this membership?",
    description: "",
    confirm: "Renew membership",
    pending: "Renewing",
    toast: "Membership renewed.",
  },
  freeze: {
    title: "Freeze this membership?",
    description:
      "The membership pauses until you unfreeze it. The end date stays where it is until then, and each freeze adds back at most 60 days.",
    confirm: "Freeze membership",
    pending: "Freezing",
    toast: "Membership frozen.",
  },
  unfreeze: {
    title: "Unfreeze this membership?",
    description:
      "Each whole day it was frozen, counted in India time, is added to the end date, up to 60 days. Unfreezing on the day it was frozen adds nothing.",
    confirm: "Unfreeze membership",
    pending: "Unfreezing",
    toast: "Membership unfrozen.",
  },
  leave: {
    title: "Mark this member as left?",
    description:
      "This frees their seat and removes them from the current list. A frozen membership stops being frozen; nothing else about it changes.",
    confirm: "Mark left",
    pending: "Marking left",
    toast: "Member marked as left.",
  },
  restore: {
    title: "Restore this member?",
    description: "They show on the current list again. Their membership is unchanged, and a freeze that ended when they left stays ended.",
    confirm: "Restore",
    pending: "Restoring",
    toast: "Member restored.",
  },
};

const RUN = {
  freeze: freezeMembership,
  unfreeze: unfreezeMembership,
  leave: leaveMember,
  restore: restoreMember,
} as const;

type ConfirmInput =
  | { action: "renew"; payment: MembershipPayment }
  | { action: keyof typeof RUN };

/**
 * Renew uses the product's current duration, which this screen doesn't quote: an active membership keeps
 * its start and extends from its current end, while an expired one starts a new period today.
 */
function renewDescription(member: Member | null): string {
  const period =
    member?.membership?.status === "expired"
      ? "The current period has ended, so a new one starts today."
      : "The current period is extended from its end date.";
  return `${period} ${LIST_PRICE_NOTE}`;
}

export function MembershipActionDialog({
  action,
  member,
  open,
  onOpenChange,
  onSaved,
}: {
  action: MembershipConfirmAction | null;
  member: Member | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const run = useMutation({
    mutationFn: (input: ConfirmInput) => {
      if (!member) {
        throw new Error("No member selected");
      }
      if (input.action === "renew") {
        return renewMembership(member.id, input.payment);
      }
      return RUN[input.action](member.id);
    },
    onSuccess: async (_member, input) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.members });
      if (input.action === "renew") {
        await queryClient.invalidateQueries({ queryKey: queryKeys.gymFinance });
      }
      onSaved?.();
      toast.add({ title: COPY[input.action].toast, type: "success" });
      onOpenChange(false);
    },
  });
  const copy = action ? COPY[action] : null;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          run.reset();
        }
        onOpenChange(next);
      }}
    >
      <AlertDialogContent className={DIALOG_CLASS}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {copy?.title ?? "Continue?"}
            {member ? <span className="font-normal text-muted-foreground"> {member.fullName}</span> : null}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {action === "renew" ? renewDescription(member) : copy?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {action === "renew" && member ? (
          <RenewPaymentForm
            key={member.id}
            member={member}
            pending={run.isPending}
            error={run.isError ? getErrorMessage(run.error) : null}
            onSubmit={(payment) => run.mutate({ action: "renew", payment })}
          />
        ) : (
          <>
            {run.isError ? (
              <p className="text-sm text-destructive" role="alert">{getErrorMessage(run.error)}</p>
            ) : null}
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={run.isPending}>Cancel</AlertDialogCancel>
              <Button
                type="button"
                disabled={!action || action === "renew" || !member || run.isPending}
                onClick={() => {
                  if (action && action !== "renew") {
                    run.mutate({ action });
                  }
                }}
              >
                {run.isPending ? copy?.pending : copy?.confirm}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RenewPaymentForm({
  member,
  pending,
  error,
  onSubmit,
}: {
  member: Member;
  pending: boolean;
  error: string | null;
  onSubmit: (payment: MembershipPayment) => void;
}) {
  const products = useQuery({
    queryKey: queryKeys.membershipProducts,
    queryFn: getMembershipProducts,
  });
  const product =
    products.data?.products.find((item) => item.id === member.membership?.productId) ?? null;

  if (products.isPending) {
    return (
      <>
        <p className="text-sm text-muted-foreground">Loading products…</p>
        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={pending}>Cancel</AlertDialogCancel>
          <Button type="button" disabled>
            Renew membership
          </Button>
        </AlertDialogFooter>
      </>
    );
  }

  return (
    <RenewPaymentFields
      defaultAmount={product ? rupeeInput(product.price) : ""}
      listPrice={product?.price ?? null}
      pending={pending}
      error={error}
      onSubmit={onSubmit}
    />
  );
}

function RenewPaymentFields({
  defaultAmount,
  listPrice,
  pending,
  error,
  onSubmit,
}: {
  defaultAmount: string;
  listPrice: number | null;
  pending: boolean;
  error: string | null;
  onSubmit: (payment: MembershipPayment) => void;
}) {
  const form = useForm<MembershipPaymentValues>({
    resolver: zodResolver(membershipPaymentSchema),
    defaultValues: emptyPayment(defaultAmount),
  });
  const submit = form.handleSubmit((values) => onSubmit(toPaymentRequest(values)));

  return (
    <>
      <form id="renew-membership-form" className="space-y-5" onSubmit={submit} noValidate>
        <MembershipPaymentFields
          register={form.register}
          control={form.control}
          errors={form.formState.errors}
          listPrice={listPrice}
        />
      </form>
      {error ? (
        <p className="text-sm text-destructive" role="alert">{error}</p>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel type="button" disabled={pending}>Cancel</AlertDialogCancel>
        <Button type="submit" form="renew-membership-form" disabled={pending}>
          {pending ? "Renewing" : "Renew membership"}
        </Button>
      </AlertDialogFooter>
    </>
  );
}
