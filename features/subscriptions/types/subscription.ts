import type { SubscriptionStatus } from "@/constants/permissions";
import type { BillingInterval, PlanFeatures } from "@/features/subscriptions/types/plan";
import type { PlanLimit } from "@/types/plan-limit";

/**
 * A trialing, active, or expired subscription reports the plan values copied when it started or was
 * renewed. A `pending_payment` request reports its plan's current values and has no period.
 * `failed` is terminal and is not in effect.
 */
export interface Subscription {
  id: string;
  status: SubscriptionStatus;
  planCode: string;
  planName: string;
  priceMonthlyPaise: number;
  currency: "INR";
  featureFlags: string[];
  maxMembers: PlanLimit;
  maxStaff: PlanLimit;
  maxBranches: PlanLimit;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  createdAt: string;
}

export interface AdminSubscription extends Subscription {
  gymId: string;
  gymName: string | null;
  ownerEmail: string;
}

/** GET /subscriptions/me */
export interface MySubscriptionResponse {
  current: Subscription | null;
  pending: Subscription | null;
  trialUsed: boolean;
}

export interface SubscriptionsResponse {
  subscriptions: AdminSubscription[];
  nextCursor?: string | null;
}

export interface SelectPlanRequest {
  planCode: string;
}

export type PlanChange = "upgrade" | "downgrade" | "switch";

/** A subscription row from GET /organizations/:id/subscriptions. */
export interface OrganizationSubscription extends Subscription {
  billingInterval: BillingInterval;
  features: PlanFeatures;
  maxStorageBytes: PlanLimit;
}

export interface OrganizationSubscriptionHistory {
  subscriptions: OrganizationSubscription[];
}

export interface OrganizationSubscriptionChange {
  change: PlanChange;
  subscription: OrganizationSubscription;
}
