"use client";

import { useState } from "react";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { planActions } from "@/features/subscriptions/components/owner/plan-actions";
import { PlanDetails } from "@/features/subscriptions/components/owner/plan-details";
import { SelectPlanDialog, type PlanSelection } from "@/features/subscriptions/components/owner/select-plan-dialog";
import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/format";
import type { Plan } from "@/features/subscriptions/types/plan";
import type { MySubscriptionResponse } from "@/features/subscriptions/types/subscription";
import { useAvailablePlans } from "@/features/subscriptions/api/subscriptions.hooks";

function trialText(days: number): string {
  return days === 0 ? "No free trial" : `${days}-day free trial`;
}

function PlanCardActions({
  plan,
  subscription,
  onSelect,
}: {
  plan: Plan;
  subscription: MySubscriptionResponse | null;
  onSelect: (selection: PlanSelection) => void;
}) {
  if (!subscription) {
    return null;
  }
  const { canStartTrial, request } = planActions(plan, subscription);
  const requestKind = request === "switch" ? "switch" : "request";

  return (
    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
      {canStartTrial ? (
        <Button type="button" className="h-9" onClick={() => onSelect({ kind: "trial", plan })}>
          Start free trial ({plan.trialDays} days)
        </Button>
      ) : null}
      {request === "request" || request === "switch" ? (
        <Button
          type="button"
          variant={canStartTrial ? "outline" : "default"}
          className="h-9"
          onClick={() => onSelect({ kind: requestKind, plan })}
        >
          {request === "switch" ? "Switch request" : "Request plan"}
        </Button>
      ) : null}
      {request === "requested" ? <span className="text-sm text-muted-foreground">Requested</span> : null}
      {request === "hidden" ? (
        <span className="text-sm text-muted-foreground">Your current plan</span>
      ) : null}
    </div>
  );
}

export function PlanList({ subscription }: { subscription: MySubscriptionResponse | null }) {
  const [selection, setSelection] = useState<PlanSelection | null>(null);
  const plans = useAvailablePlans();

  return (
    <section className="space-y-4" aria-labelledby="available-plans-title">
      <h2 id="available-plans-title" className="text-lg font-semibold">
        Available plans
      </h2>
      <QueryResult
        isLoading={plans.isLoading}
        isError={plans.isError}
        error={plans.error}
        onRetry={() => void plans.refetch()}
      >
        {plans.data && plans.data.plans.length === 0 ? (
          <EmptyBlock title="No plans are available yet." description="Check back later." />
        ) : plans.data ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {plans.data.plans.map((plan) => (
              <li key={plan.code} className="flex flex-col gap-5 rounded-xl border border-border bg-card px-6 py-5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold">{plan.name}</h3>
                  <p className="text-2xl font-semibold tabular-nums">
                    {formatPaise(plan.priceMonthlyPaise)}
                    <span className="text-sm font-normal text-muted-foreground"> / month</span>
                  </p>
                  <p className="text-sm text-muted-foreground">{trialText(plan.trialDays)}</p>
                </div>
                <PlanDetails
                  maxMembers={plan.maxMembers}
                  maxStaff={plan.maxStaff}
                  maxBranches={plan.maxBranches}
                  featureFlags={plan.featureFlags}
                />
                <PlanCardActions plan={plan} subscription={subscription} onSelect={setSelection} />
              </li>
            ))}
          </ul>
        ) : null}
      </QueryResult>
      <SelectPlanDialog
        selection={selection}
        onOpenChange={(open) => {
          if (!open) {
            setSelection(null);
          }
        }}
      />
    </section>
  );
}
