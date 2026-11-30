"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CHANGE_LABEL, currentEntitlement, resumableSubscription } from "@/components/admin/entitlement-actions";
import { PLAN_FEATURE_FIELDS, billingIntervalLabel } from "@/components/admin/plan-form-schema";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { SubscriptionStatusText } from "@/components/layout/subscription-status-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getAvailablePlans } from "@/lib/api/plans";
import { queryKeys } from "@/lib/api/query-keys";
import {
  assignOrganizationPlan,
  changeOrganizationPlan,
  getOrganizationSubscriptions,
  resumeOrganizationPlan,
  suspendOrganizationPlan,
} from "@/lib/api/subscriptions";
import { formatDateTime, formatLimit, formatStorage } from "@/lib/format";
import type { PlanFeatures } from "@/types/plan";
import type { OrganizationSubscription, PlanChange } from "@/types/subscription";

export function OrganizationEntitlement({ organizationId, archived }: { organizationId: string; archived: boolean }) {
  const { can } = usePermissions();
  if (!can(PERMISSIONS.MANAGE_SUBSCRIPTIONS)) {
    return null;
  }
  if (archived) {
    return (
      <section className="mb-8 space-y-3">
        <h2 className="text-sm font-medium">Entitlement</h2>
        <p className="text-sm text-muted-foreground">Archived organizations cannot be assigned a plan.</p>
      </section>
    );
  }
  return <EntitlementPanel organizationId={organizationId} />;
}

function EntitlementPanel({ organizationId }: { organizationId: string }) {
  const queryClient = useQueryClient();
  const history = useQuery({
    queryKey: queryKeys.organizationSubscriptions(organizationId),
    queryFn: () => getOrganizationSubscriptions(organizationId),
  });
  const plans = useQuery({ queryKey: queryKeys.plans, queryFn: getAvailablePlans, retry: false });
  const [planCode, setPlanCode] = useState("");
  const [trial, setTrial] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [changeLabel, setChangeLabel] = useState<PlanChange | null>(null);

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: queryKeys.organizationSubscriptions(organizationId) });
  }

  const assign = useMutation({
    mutationFn: () => assignOrganizationPlan(organizationId, planCode, trial),
    onSuccess: async () => {
      setChangeLabel(null);
      setMessage(null);
      toast.add({ title: trial ? "Trial started" : "Plan assigned", type: "success" });
      await refresh();
    },
    onError: (error) => setMessage(getErrorMessage(error)),
  });
  const change = useMutation({
    mutationFn: () => changeOrganizationPlan(organizationId, planCode),
    onSuccess: async (result) => {
      setChangeLabel(result.change);
      setMessage(null);
      toast.add({
        title: `${CHANGE_LABEL[result.change]} applied`,
        description: "The previous period ended immediately.",
        type: "success",
      });
      await refresh();
    },
    onError: (error) => setMessage(getErrorMessage(error)),
  });
  const suspend = useMutation({
    mutationFn: () => suspendOrganizationPlan(organizationId),
    onSuccess: async () => {
      setMessage(null);
      toast.add({ title: "Subscription suspended", type: "success" });
      await refresh();
    },
    onError: (error) => setMessage(getErrorMessage(error)),
  });
  const resume = useMutation({
    mutationFn: () => resumeOrganizationPlan(organizationId),
    onSuccess: async () => {
      setMessage(null);
      toast.add({ title: "Subscription resumed", type: "success" });
      await refresh();
    },
    onError: (error) => setMessage(getErrorMessage(error)),
  });

  if (history.isError) {
    return (
      <section className="mb-8 space-y-3">
        <h2 className="text-sm font-medium">Entitlement</h2>
        <ErrorBlock message={getErrorMessage(history.error)} onRetry={() => void history.refetch()} />
      </section>
    );
  }
  if (!history.data) {
    return null;
  }

  const rows = history.data.subscriptions;
  const current = currentEntitlement(rows);
  const resumeRow = current ? null : resumableSubscription(rows);
  const choices = (plans.data?.plans ?? []).filter((plan) => plan.isActive && plan.code !== current?.planCode);
  const pending = assign.isPending || change.isPending || suspend.isPending || resume.isPending;

  return (
    <section className="mb-6 space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Entitlement</h2>
      {current ? <EntitlementCard subscription={current} /> : <EmptyBlock title="No plan is in effect." />}
      {changeLabel ? (
        <p className="text-sm text-muted-foreground">
          Last change: {CHANGE_LABEL[changeLabel]}. The previous period ended immediately, with no credit.
        </p>
      ) : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <div className="flex flex-wrap items-end gap-3">
        {plans.isError && !isStatus(plans.error, 403) ? <p className="text-sm text-destructive">{getErrorMessage(plans.error)}</p> : null}
        {plans.isPending ? null : plans.data ? (
          <div className="w-56">
            <ChoiceSelect
              id="entitlement-plan"
              label={current ? "Change plan" : "Assign plan"}
              value={planCode}
              items={choices.map((plan) => ({ value: plan.code, label: `${plan.name} (${plan.code})` }))}
              onChange={setPlanCode}
            />
          </div>
        ) : (
          <div className="w-56 space-y-2">
            <Label htmlFor="entitlement-code">{current ? "Change plan" : "Assign plan"}</Label>
            <Input id="entitlement-code" value={planCode} autoComplete="off" onChange={(event) => setPlanCode(event.target.value)} />
          </div>
        )}
        {current ? (
          <Button type="button" disabled={pending || planCode.length === 0} onClick={() => change.mutate()}>
            {change.isPending ? "Changing" : "Change plan"}
          </Button>
        ) : (
          <>
            <Label className="flex h-9 cursor-pointer items-center gap-2 text-sm font-normal">
              <Checkbox checked={trial} onCheckedChange={(checked) => setTrial(checked === true)} />
              Start trial
            </Label>
            <Button type="button" disabled={pending || planCode.length === 0} onClick={() => assign.mutate()}>
              {assign.isPending ? "Assigning" : "Assign plan"}
            </Button>
          </>
        )}
        {current && (current.status === "trialing" || current.status === "active") ? (
          <Button type="button" variant="destructive" disabled={pending} onClick={() => suspend.mutate()}>
            {suspend.isPending ? "Suspending" : "Suspend"}
          </Button>
        ) : null}
        {resumeRow ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => resume.mutate()}>
            {resume.isPending ? "Resuming" : "Resume"}
          </Button>
        ) : null}
      </div>
      <h3 className="text-sm font-medium">History</h3>
      {rows.length === 0 ? <EmptyBlock title="No subscriptions." /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Status</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Interval</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Limits</TableHead>
              <TableHead>Features</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell><SubscriptionStatusText status={row.status} /></TableCell>
                <TableCell>
                  <p className="font-medium">{row.planName}</p>
                  <p className="text-xs text-muted-foreground">{row.planCode}</p>
                </TableCell>
                <TableCell>{billingIntervalLabel(row.billingInterval)}</TableCell>
                <TableCell>
                  {row.currentPeriodStart ? formatDateTime(row.currentPeriodStart) : "—"}
                  {" – "}
                  {row.currentPeriodEnd ? formatDateTime(row.currentPeriodEnd) : "—"}
                </TableCell>
                <TableCell className="text-sm">
                  Staff {formatLimit(row.maxStaff)}, members {formatLimit(row.maxMembers)}, branches {formatLimit(row.maxBranches)}, storage {formatStorage(row.maxStorageBytes)}
                </TableCell>
                <TableCell>{featureSummary(row.features)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

function EntitlementCard({ subscription }: { subscription: OrganizationSubscription }) {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-medium">{subscription.planName}</p>
        <p className="text-sm text-muted-foreground">{subscription.planCode}</p>
        <SubscriptionStatusText status={subscription.status} />
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Detail label="Interval" value={billingIntervalLabel(subscription.billingInterval)} />
        <Detail label="Period start" value={subscription.currentPeriodStart ? formatDateTime(subscription.currentPeriodStart) : "—"} />
        <Detail label="Period end" value={subscription.currentPeriodEnd ? formatDateTime(subscription.currentPeriodEnd) : "—"} />
        <Detail label="Staff limit" value={formatLimit(subscription.maxStaff)} />
        <Detail label="Member limit" value={formatLimit(subscription.maxMembers)} />
        <Detail label="Branch limit" value={formatLimit(subscription.maxBranches)} />
        <Detail label="Storage quota" value={formatStorage(subscription.maxStorageBytes)} />
        {PLAN_FEATURE_FIELDS.map((field) => (
          <Detail key={field.key} label={field.label} value={subscription.features[field.key] ? "On" : "Off"} />
        ))}
      </dl>
    </div>
  );
}

function featureSummary(features: PlanFeatures): string {
  const enabled = PLAN_FEATURE_FIELDS.filter((field) => features[field.key]).map((field) => field.label);
  return enabled.length > 0 ? enabled.join(", ") : "None";
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}
