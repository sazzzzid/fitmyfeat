import { queryKeyRoots } from "@/lib/api/query-key-roots";
import type { SubscriptionStatus } from "@/constants/permissions";

export const subscriptionKeys = {
  /** Available plans. Also the prefix of `plansAll`, so invalidating it refreshes both lists. */
  plans: queryKeyRoots.plans,
  plansAll: [...queryKeyRoots.plans, "all"] as const,
  /** Prefix of every subscription query. */
  subscriptions: queryKeyRoots.subscriptions,
  subscriptionsMe: [...queryKeyRoots.subscriptions, "me"] as const,
  subscriptionsList: (status: SubscriptionStatus | "all", query = "", cursor = "") =>
    [...queryKeyRoots.subscriptions, "list", status, query.trim(), cursor] as const,
  /** Every subscription row. Not a table page. */
  subscriptionsCollected: [...queryKeyRoots.subscriptions, "collected"] as const,
  organizationSubscriptions: (id: string) => [...queryKeyRoots.organizations, id, "subscriptions"] as const,
};
