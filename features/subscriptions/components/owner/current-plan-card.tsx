import { PlanDetails } from "@/features/subscriptions/components/owner/plan-details";
import { StatusText } from "@/components/layout/status-text";
import { SubscriptionStatusText } from "@/features/subscriptions/components/subscription-status-text";
import { SUBSCRIPTION_STATUS } from "@/constants/permissions";
import { formatDate, formatPaise } from "@/lib/format";
import type { MySubscriptionResponse, Subscription } from "@/features/subscriptions/types/subscription";

function periodText(subscription: Subscription): string | null {
  if (!subscription.currentPeriodEnd) {
    return null;
  }
  const end = formatDate(subscription.currentPeriodEnd);
  switch (subscription.status) {
    case SUBSCRIPTION_STATUS.TRIALING:
      return `Trial ends ${end}.`;
    case SUBSCRIPTION_STATUS.ACTIVE:
      return `Current period ends ${end}.`;
    case SUBSCRIPTION_STATUS.EXPIRED:
      return `Your ${subscription.planName} plan ended on ${end}. Request a plan to continue.`;
    case SUBSCRIPTION_STATUS.PENDING_PAYMENT:
    case SUBSCRIPTION_STATUS.FAILED:
    case SUBSCRIPTION_STATUS.SUSPENDED:
      return null;
  }
}

/** Shows the backend's view of the gym's subscription. Values come from the subscription's own snapshot. */
export function CurrentPlanCard({ subscription }: { subscription: MySubscriptionResponse }) {
  const { current, pending } = subscription;
  const period = current ? periodText(current) : null;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5" aria-labelledby="current-plan-title">
      <h2 id="current-plan-title" className="text-base font-semibold">
        Current plan
      </h2>
      {current ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-lg font-semibold">{current.planName}</p>
              <SubscriptionStatusText status={current.status} />
            </div>
            <p className="text-sm tabular-nums text-muted-foreground">{formatPaise(current.priceMonthlyPaise)} / month</p>
          </div>
          {period ? <p className="text-sm text-muted-foreground">{period}</p> : null}
          {current.status === SUBSCRIPTION_STATUS.EXPIRED ? (
            <p className="text-sm text-muted-foreground">
              This plan has ended. These limits are not in effect. Member adds wait until a trial or a paid plan is
              running.
            </p>
          ) : null}
          <PlanDetails
            maxMembers={current.maxMembers}
            maxStaff={current.maxStaff}
            maxBranches={current.maxBranches}
            featureFlags={current.featureFlags}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No plan yet. Choose a plan below.</p>
      )}
      {pending ? (
        <div className="space-y-1 border-t border-border pt-4">
          <StatusText label="Pending payment" tone="warning" />
          <p className="text-sm text-muted-foreground">
            Requested: {pending.planName}. The platform team will contact you to collect payment. A Super Admin will
            activate it after payment is confirmed.
          </p>
        </div>
      ) : null}
    </section>
  );
}
