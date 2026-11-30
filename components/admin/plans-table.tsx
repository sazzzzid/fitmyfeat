"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeactivatePlanDialog } from "@/components/admin/deactivate-plan-dialog";
import { billingIntervalLabel, PLAN_FEATURE_FIELDS } from "@/components/admin/plan-form-schema";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { deletePlan, getAllPlans, updatePlan } from "@/lib/api/plans";
import { queryKeys } from "@/lib/api/query-keys";
import { formatLimit, formatPaise, formatStorage } from "@/lib/format";
import type { Plan } from "@/types/plan";

function trialLabel(days: number): string {
  if (days === 0) {
    return "None";
  }
  return days === 1 ? "1 day" : `${days} days`;
}

export function PlansTable({ onEdit }: { onEdit: (plan: Plan) => void }) {
  const queryClient = useQueryClient();
  const [deactivating, setDeactivating] = useState<Plan | null>(null);
  const [deleting, setDeleting] = useState<Plan | null>(null);
  const plans = useQuery({ queryKey: queryKeys.plansAll, queryFn: getAllPlans });
  const activate = useMutation({
    mutationFn: (code: string) => updatePlan(code, { isActive: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
      toast.add({ title: "Plan activated.", type: "success" });
    },
    onError: (error) => {
      toast.add({ title: "Unable to activate the plan.", description: getErrorMessage(error), type: "error" });
    },
  });

  return (
    <QueryResult
      isLoading={plans.isLoading}
      isError={plans.isError}
      error={plans.error}
      onRetry={() => void plans.refetch()}
    >
      {plans.data && plans.data.plans.length === 0 ? (
        <EmptyBlock title="No plans found." />
      ) : plans.data ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Catalog price</TableHead>
                <TableHead>Interval</TableHead>
                <TableHead>Trial</TableHead>
                <TableHead className="text-right">Members</TableHead>
                <TableHead className="text-right">Staff</TableHead>
                <TableHead className="text-right">Branches</TableHead>
                <TableHead className="text-right">Storage</TableHead>
                <TableHead>Eligibility</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.data.plans.map((plan) => (
                <TableRow key={plan.code} className="h-14">
                  <TableCell>
                    <p className="font-medium">{plan.name}</p>
                    <p className="text-xs text-muted-foreground">{plan.code}</p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatPaise(plan.priceMonthlyPaise)}</TableCell>
                  <TableCell>{billingIntervalLabel(plan.billingInterval)}</TableCell>
                  <TableCell>{trialLabel(plan.trialDays)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatLimit(plan.maxMembers)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatLimit(plan.maxStaff)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatLimit(plan.maxBranches)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatStorage(plan.maxStorageBytes)}</TableCell>
                  <TableCell>{eligibilityLabel(plan)}</TableCell>
                  <TableCell>
                    <StatusText label={plan.isActive ? "Active" : "Inactive"} tone={plan.isActive ? "success" : "muted"} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => onEdit(plan)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setDeleting(plan)}>
                        Delete
                      </Button>
                      {plan.isActive ? (
                        <Button type="button" variant="outline" onClick={() => setDeactivating(plan)}>
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={activate.isPending && activate.variables === plan.code}
                          onClick={() => activate.mutate(plan.code)}
                        >
                          {activate.isPending && activate.variables === plan.code ? "Activating" : "Activate"}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <DeletePlanDialog
            plan={deleting}
            open={deleting !== null}
            onOpenChange={(open) => {
              if (!open) {
                setDeleting(null);
              }
            }}
          />
          <DeactivatePlanDialog
            plan={deactivating}
            open={deactivating !== null}
            onOpenChange={(open) => {
              if (!open) {
                setDeactivating(null);
              }
            }}
          />
        </>
      ) : null}
    </QueryResult>
  );
}

function eligibilityLabel(plan: Plan): string {
  const enabled = PLAN_FEATURE_FIELDS.filter((field) => plan.features[field.key]).map((field) => field.label);
  return enabled.length > 0 ? enabled.join(", ") : "None";
}

function DeletePlanDialog({
  plan,
  open,
  onOpenChange,
}: {
  plan: Plan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (code: string) => deletePlan(code),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
      toast.add({ title: "Plan deleted.", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this plan?</AlertDialogTitle>
          <AlertDialogDescription>
            {plan ? `${plan.name} can be deleted only while no subscription uses it.` : "This plan can be deleted only while it is unused."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {remove.isError ? <p className="text-sm text-destructive" role="alert">{getErrorMessage(remove.error)}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={!plan || remove.isPending}
            onClick={() => {
              if (plan) {
                remove.mutate(plan.code);
              }
            }}
          >
            {remove.isPending ? "Deleting" : "Delete plan"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
