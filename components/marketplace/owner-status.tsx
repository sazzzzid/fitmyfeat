"use client";

import { useQuery } from "@tanstack/react-query";
import { RestrictionList } from "@/components/marketplace/restrictions";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { API_MESSAGES } from "@/constants/api-messages";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getGymMarketplace } from "@/lib/api/marketplace";
import { queryKeys } from "@/lib/api/query-keys";
import { marketplaceConditionRows, marketplaceWords } from "@/lib/marketplace/rules";
import type { GymMarketplaceStatus, MarketplaceActivationStatus } from "@/types/marketplace";

export function OwnerMarketplaceStatus() {
  const status = useQuery({ queryKey: queryKeys.gymMarketplace, queryFn: getGymMarketplace });

  if (status.isPending) {
    return <LoadingBlock />;
  }
  if (status.isError && isStatus(status.error, 404)) {
    return <EmptyBlock title={API_MESSAGES.gymNotFound} />;
  }
  if (status.isError) {
    return <ErrorBlock message={getErrorMessage(status.error)} onRetry={() => void status.refetch()} />;
  }
  return status.data ? <StatusView status={status.data} /> : null;
}

function StatusView({ status }: { status: GymMarketplaceStatus }) {
  const conditions = marketplaceConditionRows(status.conditions);
  const blocked = conditions.filter((condition) => condition.blocked).length;
  const suspended = status.conditions.suspended;

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-border bg-card px-6 py-5">
        <p className="text-sm text-muted-foreground">Availability</p>
        <div className="mt-2">
          <StatusText
            label={status.availability ? "Available" : "Blocked"}
            tone={status.availability ? "success" : "warning"}
          />
        </div>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          {status.availability
            ? "This gym can use the marketplace."
            : "This gym cannot use the marketplace until every blocked condition is clear."}
        </p>
        {suspended ? (
          <p className="mt-2 max-w-xl text-sm">{status.suspensionReason ?? "Suspended"}</p>
        ) : null}

        <dl className="mt-6 grid gap-x-8 gap-y-5 border-t border-border pt-5 sm:grid-cols-2">
          <Fact label="Activity">
            <OnOff on={status.activityAllowed} onLabel="Allowed" offLabel="Not allowed" />
          </Fact>
          <Fact label="Product management">
            <OnOff on={status.productManagementAllowed} onLabel="Allowed" offLabel="Not allowed" />
          </Fact>
          <Fact label="Subscription">
            <StatusText label={marketplaceWords(status.subscriptionStatus)} tone={subscriptionTone(status.subscriptionStatus)} />
          </Fact>
          <Fact label="Activation">
            <StatusText label={marketplaceWords(status.activationStatus)} tone={activationTone(status.activationStatus)} />
          </Fact>
        </dl>

        {status.restrictions.length > 0 ? (
          <div className="mt-6 space-y-2 border-t border-border pt-5">
            <h2 className="text-sm font-medium">Restrictions</h2>
            <RestrictionList restrictions={status.restrictions} />
          </div>
        ) : null}
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-semibold">Conditions</h2>
          <p className="text-sm text-muted-foreground">{blocked === 0 ? "All clear" : `${blocked} blocked`}</p>
        </div>
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {conditions.map((condition) => (
            <li key={condition.label} className="flex items-start justify-between gap-4 px-5 py-3.5">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium">{condition.label}</p>
                <p className="text-sm text-muted-foreground">{condition.detail}</p>
              </div>
              <StatusText
                className="shrink-0"
                label={condition.blocked ? "Blocked" : "Clear"}
                tone={condition.blocked ? "warning" : "success"}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function OnOff({ on, onLabel, offLabel }: { on: boolean; onLabel: string; offLabel: string }) {
  return <StatusText label={on ? onLabel : offLabel} tone={on ? "success" : "warning"} />;
}

function subscriptionTone(status: string): StatusTone {
  if (status === "active") {
    return "success";
  }
  if (status === "trialing") {
    return "info";
  }
  if (status === "pending_payment" || status === "suspended") {
    return "warning";
  }
  return "muted";
}

function activationTone(status: MarketplaceActivationStatus): StatusTone {
  if (status === "enabled") {
    return "success";
  }
  if (status === "suspended") {
    return "warning";
  }
  return "muted";
}
