import { SUBSCRIPTION_STATUS_LIST, type SubscriptionStatus } from "@/constants/permissions";

export type SubscriptionFilter = SubscriptionStatus | "all";

/** Reads `?status=`. Unknown values fall back to "all" so the backend never gets an invalid filter. */
export function parseStatusFilter(value: string | null): SubscriptionFilter {
  return SUBSCRIPTION_STATUS_LIST.find((status) => status === value) ?? "all";
}

export type SubscriptionAction = "mark_paid" | "renew";

/**
 * `mark-paid` activates a request or renews an active subscription. Trials can't be marked paid.
 * Expired rows get no action because expired trials and expired paid plans look the same in the API.
 * A failed request is terminal.
 */
export function subscriptionAction(status: SubscriptionStatus): SubscriptionAction | null {
  switch (status) {
    case "pending_payment":
      return "mark_paid";
    case "active":
      return "renew";
    case "trialing":
    case "expired":
    case "failed":
    case "suspended":
      return null;
  }
}

/** Only a pending request can be marked failed. Trials and active subscriptions cannot. */
export function canMarkSubscriptionFailed(status: SubscriptionStatus): boolean {
  return status === "pending_payment";
}
