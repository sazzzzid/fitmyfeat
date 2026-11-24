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
import { updatePlan } from "@/lib/api/plans";
import { queryKeys } from "@/lib/api/query-keys";
import type { Plan } from "@/types/plan";

export function DeactivatePlanDialog({
  plan,
  open,
  onOpenChange,
}: {
  plan: Plan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const deactivate = useMutation({
    mutationFn: (code: string) => updatePlan(code, { isActive: false }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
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
