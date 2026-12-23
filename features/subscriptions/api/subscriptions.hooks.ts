"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeyRoots } from "@/lib/api/query-key-roots";
import { deletePlan, updatePlan } from "@/features/subscriptions/api/plans.fetchers";
import { markSubscriptionPaid, requestPlan, startTrial } from "@/features/subscriptions/api/subscriptions.fetchers";
import { subscriptionKeys } from "@/features/subscriptions/api/subscriptions.keys";
import type { Plan } from "@/features/subscriptions/types/plan";
import type { AdminSubscription } from "@/features/subscriptions/types/subscription";
import { allPlansQuery, availablePlansQuery, mySubscriptionQuery, organizationSubscriptionsQuery, subscriptionPageQuery, allSubscriptionsQuery } from "@/features/subscriptions/api/subscriptions.queries";
import type { SubscriptionFilter } from "@/features/subscriptions/lib/subscription-actions";

export function useAllSubscriptions(enabled: boolean) {
  return useQuery({ ...allSubscriptionsQuery(), enabled });
}

export function useOrganizationSubscriptions(organizationId: string, enabled = true) {
  return useQuery({ ...organizationSubscriptionsQuery(organizationId), enabled });
}

export function useAvailablePlans() {
  return useQuery(availablePlansQuery());
}

export function useAllPlans() {
  return useQuery(allPlansQuery());
}

export function useSubscriptionPage(filter: SubscriptionFilter, query: string, cursor: string) {
  return useQuery(subscriptionPageQuery(filter, query, cursor));
}

export function useMySubscription() {
  return useQuery(mySubscriptionQuery());
}

// Mutation hooks. Each one awaits its invalidations, then calls `onSuccess`, as the screens did.

type PlanChoice = { kind: "trial" | "request" | "switch"; plan: Plan };

/** Starts a trial, or requests a plan (also used to switch). Refreshes the subscription and the signed-in user. */
export function useSelectPlan(options: { onSuccess?: (choice: PlanChoice) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, plan }: PlanChoice) => (kind === "trial" ? startTrial(plan.code) : requestPlan(plan.code)),
    onSuccess: async (_subscription, choice) => {
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.subscriptionsMe });
      await queryClient.invalidateQueries({ queryKey: queryKeyRoots.currentUser });
      options.onSuccess?.(choice);
    },
  });
}

export function useActivatePlan(options: { onSuccess?: () => void; onError?: (error: Error) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => updatePlan(code, { isActive: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.plans });
      options.onSuccess?.();
    },
    onError: (error) => {
      options.onError?.(error);
    },
  });
}

export function useDeactivatePlan(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => updatePlan(code, { isActive: false }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.plans });
      options.onSuccess?.();
    },
  });
}

export function useDeletePlan(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => deletePlan(code),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.plans });
      options.onSuccess?.();
    },
  });
}

/** Marks a subscription paid. Also refreshes platform finance. `onSuccess` gets the screen's selection back. */
export function useMarkSubscriptionPaid<V extends { subscription: AdminSubscription }>(options: { onSuccess?: (selection: V) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ subscription }: V) => markSubscriptionPaid(subscription.id),
    onSuccess: async (_saved, selection) => {
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.subscriptions });
      await queryClient.invalidateQueries({ queryKey: queryKeyRoots.platformFinance });
      options.onSuccess?.(selection);
    },
  });
}
