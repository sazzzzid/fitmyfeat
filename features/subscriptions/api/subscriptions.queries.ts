import { queryOptions } from "@tanstack/react-query";
import { getAllPlans, getAvailablePlans } from "@/features/subscriptions/api/plans.fetchers";
import { collectSubscriptions, getMySubscription, getOrganizationSubscriptions, getSubscriptions } from "@/features/subscriptions/api/subscriptions.fetchers";
import { subscriptionKeys } from "@/features/subscriptions/api/subscriptions.keys";
import type { SubscriptionFilter } from "@/features/subscriptions/lib/subscription-actions";

export function allSubscriptionsQuery() {
  return queryOptions({
    queryKey: subscriptionKeys.subscriptionsCollected,
    queryFn: () => collectSubscriptions(),
  });
}

export function organizationSubscriptionsQuery(organizationId: string) {
  return queryOptions({
    queryKey: subscriptionKeys.organizationSubscriptions(organizationId),
    queryFn: () => getOrganizationSubscriptions(organizationId),
  });
}

export function availablePlansQuery() {
  return queryOptions({
    queryKey: subscriptionKeys.plans,
    queryFn: getAvailablePlans,
  });
}

export function allPlansQuery() {
  return queryOptions({
    queryKey: subscriptionKeys.plansAll,
    queryFn: getAllPlans,
  });
}

export function subscriptionPageQuery(filter: SubscriptionFilter, query: string, cursor: string) {
  return queryOptions({
    queryKey: subscriptionKeys.subscriptionsList(filter, query, cursor),
    queryFn: () => getSubscriptions(filter === "all" ? undefined : filter, query, cursor),
  });
}

export function mySubscriptionQuery() {
  return queryOptions({
    queryKey: subscriptionKeys.subscriptionsMe,
    queryFn: getMySubscription,
  });
}
