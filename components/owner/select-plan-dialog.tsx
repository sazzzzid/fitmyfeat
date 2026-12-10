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
import { queryKeys } from "@/lib/api/query-keys";
import { requestPlan, startTrial } from "@/lib/api/subscriptions";
import type { Plan } from "@/types/plan";

export type PlanSelection = { kind: "trial" | "request" | "switch"; plan: Plan };

function copy({ kind, plan }: PlanSelection) {
  if (kind === "trial") {
    return {
      title: "Start your free trial",
      description: `Start a ${plan.trialDays}-day free trial of ${plan.name}? Each gym can use one free trial.`,
      confirm: "Start trial",
      pending: "Starting",
      success: "Trial started.",
    };
  }
  return {
    title: kind === "switch" ? `Switch your request to ${plan.name}?` : `Request ${plan.name}?`,
    description:
      "A Super Admin activates this plan after you pay. The platform team will contact you to collect payment. Your current plan keeps running until then.",
    confirm: kind === "switch" ? "Switch request" : "Request plan",
    pending: "Requesting",
    success: "Plan requested.",
  };
}

export function SelectPlanDialog({
  selection,
  onOpenChange,
}: {
  selection: PlanSelection | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const select = useMutation({
    mutationFn: ({ kind, plan }: PlanSelection) => (kind === "trial" ? startTrial(plan.code) : requestPlan(plan.code)),
    onSuccess: async (_subscription, { kind, plan }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.subscriptionsMe });
      await queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      toast.add({ title: copy({ kind, plan }).success, type: "success" });
      onOpenChange(false);
    },
  });
  const text = selection ? copy(selection) : null;

  return (
    <AlertDialog
      open={selection !== null}
      onOpenChange={(open) => {
        if (!open) {
          select.reset();
        }
        onOpenChange(open);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{text?.title}</AlertDialogTitle>
          <AlertDialogDescription>{text?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {select.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(select.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={select.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!selection || select.isPending}
            onClick={() => {
              if (selection) {
                select.mutate(selection);
              }
            }}
          >
            {select.isPending ? text?.pending : text?.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
