"use client";

import { useQueryClient } from "@tanstack/react-query";
import { PlanForm } from "@/features/subscriptions/components/admin/plan-form";
import {
  EMPTY_PLAN_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type PlanFormValues,
} from "@/features/subscriptions/schemas/plan-form-schema";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createPlan, updatePlan } from "@/features/subscriptions/api/plans.fetchers";
import { subscriptionKeys } from "@/features/subscriptions/api/subscriptions.keys";
import type { Plan } from "@/features/subscriptions/types/plan";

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
      const patch = toUpdateRequest(values, plan);
      if (!patch) {
        return;
      }
      await updatePlan(plan.code, patch);
    } else {
      await createPlan(toCreateRequest(values));
    }
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.plans });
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
              ? "Code stays the same. An inactive plan remains in this list and is hidden from gym owners."
              : "Turn Active off to keep the plan in this list without showing it to gym owners."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <PlanForm
            key={plan?.code ?? "new"}
            mode={mode}
            plan={plan}
            defaultValues={plan ? toFormValues(plan) : EMPTY_PLAN_FORM}
            onSave={save}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
