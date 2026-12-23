"use client";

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
import { useDeactivatePlan } from "@/features/subscriptions/api/subscriptions.hooks";
import type { Plan } from "@/features/subscriptions/types/plan";

export function DeactivatePlanDialog({
  plan,
  open,
  onOpenChange,
}: {
  plan: Plan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const deactivate = useDeactivatePlan({
    onSuccess: () => {
      toast.add({ title: "Plan deactivated.", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          deactivate.reset();
        }
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deactivate {plan?.name ?? "this plan"}?</AlertDialogTitle>
          <AlertDialogDescription>
            Owners will no longer see this plan. Existing subscriptions and requests keep working.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deactivate.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(deactivate.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deactivate.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={!plan || deactivate.isPending}
            onClick={() => {
              if (plan) {
                deactivate.mutate(plan.code);
              }
            }}
          >
            {deactivate.isPending ? "Deactivating" : "Deactivate plan"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
