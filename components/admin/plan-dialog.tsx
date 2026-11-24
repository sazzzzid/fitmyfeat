"use client";

import { useQueryClient } from "@tanstack/react-query";
import { PlanForm } from "@/components/admin/plan-form";
import {
  EMPTY_PLAN_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type PlanFormValues,
} from "@/components/admin/plan-form-schema";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createPlan, updatePlan } from "@/lib/api/plans";
import { queryKeys } from "@/lib/api/query-keys";
import type { Plan } from "@/types/plan";

/** `plan` null means create; a plan means edit. */
export function PlanDialog({
  open,
  plan,
  onOpenChange,
}: {
  open: boolean;
  plan: Plan | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const mode = plan ? "edit" : "create";

  async function save(values: PlanFormValues) {
    if (plan) {
      await updatePlan(plan.code, toUpdateRequest(values));
    } else {
      await createPlan(toCreateRequest(values));
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
    toast.add({ title: plan ? "Plan updated." : "Plan created.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{plan ? `Edit ${plan.name}` : "New plan"}</DialogTitle>
          <DialogDescription>
            {plan
              ? "Changes apply to new trials, requests, and renewals. Current subscriptions keep their values."
              : "The plan is visible to gym owners as soon as it's created."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <PlanForm
            key={plan?.code ?? "new"}
            mode={mode}
            defaultValues={plan ? toFormValues(plan) : EMPTY_PLAN_FORM}
            onSave={save}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
