"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { markSubscriptionFailed } from "@/features/gym-finance";
import { queryKeys } from "@/lib/api/query-keys";
import { subscriptionKeys } from "@/features/subscriptions/api/subscriptions.keys";
import { formatPaise } from "@/lib/format";
import type { AdminSubscription } from "@/features/subscriptions/types/subscription";

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

export function FailSubscriptionDialog({
  subscription,
  onOpenChange,
}: {
  subscription: AdminSubscription | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const fail = useMutation({
    mutationFn: (target: AdminSubscription) => markSubscriptionFailed(target.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.subscriptions });
      await queryClient.invalidateQueries({ queryKey: queryKeys.platformFinance });
      toast.add({ title: "Subscription marked failed.", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={subscription !== null}
      onOpenChange={(open) => {
        if (!open) {
          fail.reset();
        }
        onOpenChange(open);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Mark failed</AlertDialogTitle>
          <AlertDialogDescription>
            Marks this pending request as failed and records a failed charge. No payment is collected, and the subscription is not in effect.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {subscription ? (
          <dl className="space-y-2 rounded-lg border border-border px-4 py-3 text-sm">
            <Detail label="Gym" value={subscription.gymName ?? "Unnamed gym"} />
            <Detail label="Plan" value={subscription.planName} />
            <Detail label="Price" value={`${formatPaise(subscription.priceMonthlyPaise)} / month`} />
          </dl>
        ) : null}
        {fail.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(fail.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={fail.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!subscription || fail.isPending}
            onClick={() => {
              if (subscription) {
                fail.mutate(subscription);
              }
            }}
          >
            {fail.isPending ? "Recording" : "Mark failed"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
