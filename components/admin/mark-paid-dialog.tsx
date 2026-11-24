"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SubscriptionAction } from "@/components/admin/subscription-actions";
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
import { queryKeys } from "@/lib/api/query-keys";
import { markSubscriptionPaid } from "@/lib/api/subscriptions";
import { formatPaise } from "@/lib/format";
import type { AdminSubscription } from "@/types/subscription";

export type MarkPaidSelection = { action: SubscriptionAction; subscription: AdminSubscription };

const COPY: Record<SubscriptionAction, { title: string; description: string; confirm: string; pending: string; success: string }> = {
  mark_paid: {
    title: "Mark paid",
    description: "Starts a one-month period now. Any plan in effect for this gym ends now, with no credit for remaining time.",
    confirm: "Mark paid",
    pending: "Recording",
    success: "Payment recorded.",
  },
  renew: {
    title: "Renew subscription",
    description: "Adds one month to the current end date.",
    confirm: "Renew",
    pending: "Renewing",
    success: "Subscription renewed.",
  },
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

export function MarkPaidDialog({
  selection,
  onOpenChange,
}: {
  selection: MarkPaidSelection | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const markPaid = useMutation({
    mutationFn: ({ subscription }: MarkPaidSelection) => markSubscriptionPaid(subscription.id),
    onSuccess: async (_saved, { action }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions });
      await queryClient.invalidateQueries({ queryKey: queryKeys.platformFinance });
      toast.add({ title: COPY[action].success, type: "success" });
      onOpenChange(false);
    },
  });
  const copy = selection ? COPY[selection.action] : null;

  return (
    <AlertDialog
      open={selection !== null}
      onOpenChange={(open) => {
        if (!open) {
          markPaid.reset();
        }
        onOpenChange(open);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{copy?.title}</AlertDialogTitle>
          <AlertDialogDescription>{copy?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {selection ? (
          <dl className="space-y-2 rounded-lg border border-border px-4 py-3 text-sm">
            <Detail label="Gym" value={selection.subscription.gymName ?? "Unnamed gym"} />
            <Detail label="Plan" value={selection.subscription.planName} />
            <Detail label="Price" value={`${formatPaise(selection.subscription.priceMonthlyPaise)} / month`} />
          </dl>
        ) : null}
        {markPaid.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(markPaid.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={markPaid.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!selection || markPaid.isPending}
            onClick={() => {
              if (selection) {
                markPaid.mutate(selection);
              }
            }}
          >
            {markPaid.isPending ? copy?.pending : copy?.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
