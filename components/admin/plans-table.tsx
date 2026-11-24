"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeactivatePlanDialog } from "@/components/admin/deactivate-plan-dialog";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getAllPlans, updatePlan } from "@/lib/api/plans";
import { queryKeys } from "@/lib/api/query-keys";
import { formatLimit, formatPaise } from "@/lib/format";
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
                <TableHead className="text-right">Price / month</TableHead>
                <TableHead>Trial</TableHead>
                <TableHead className="text-right">Members</TableHead>
                <TableHead className="text-right">Staff</TableHead>
                <TableHead className="text-right">Branches</TableHead>
                <TableHead className="text-right">Flags</TableHead>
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
                  <TableCell>{trialLabel(plan.trialDays)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatLimit(plan.maxMembers)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatLimit(plan.maxStaff)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatLimit(plan.maxBranches)}</TableCell>
                  <TableCell className="text-right tabular-nums">{plan.featureFlags.length}</TableCell>
                  <TableCell>
                    <StatusText label={plan.isActive ? "Active" : "Inactive"} tone={plan.isActive ? "success" : "muted"} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => onEdit(plan)}>
                        Edit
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
