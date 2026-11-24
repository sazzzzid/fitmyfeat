import { ApiError, apiClient } from "@/lib/api/client";
import { collectPages, pageParams } from "@/lib/api/pages";
import type { SubscriptionStatus } from "@/constants/permissions";
import type {
  AdminSubscription,
  MySubscriptionResponse,
  SelectPlanRequest,
  Subscription,
  SubscriptionsResponse,
} from "@/types/subscription";

/** Returns null when the owner has no gym (404). */
export async function getMySubscription(): Promise<MySubscriptionResponse | null> {
  try {
    const response = await apiClient.get<MySubscriptionResponse>("/subscriptions/me");
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      return null;
    }
    throw error;
  }
}

export async function startTrial(planCode: string): Promise<Subscription> {
  const body: SelectPlanRequest = { planCode };
  const response = await apiClient.post<Subscription>("/subscriptions/me/trial", body);
  return response.data;
}

/** Creates the gym's plan request, or switches the existing one to this plan. */
export async function requestPlan(planCode: string): Promise<Subscription> {
  const body: SelectPlanRequest = { planCode };
  const response = await apiClient.post<Subscription>("/subscriptions/me/plan-request", body);
  return response.data;
}

/** `q` matches gym name and owner email and is omitted when blank. */
export async function getSubscriptions(status?: SubscriptionStatus, query?: string): Promise<SubscriptionsResponse> {
  const q = query?.trim();
  const subscriptions = await collectPages(async (cursor) => {
    const response = await apiClient.get<SubscriptionsResponse>("/subscriptions", {
      params: pageParams({ status, q }, cursor),
    });
    return { items: response.data.subscriptions, nextCursor: response.data.nextCursor };
  });
  return { subscriptions };
}

/** Activates a pending request, or renews an active subscription by one month. */
export async function markSubscriptionPaid(id: string): Promise<AdminSubscription> {
  const response = await apiClient.post<AdminSubscription>(`/subscriptions/${encodeURIComponent(id)}/mark-paid`);
  return response.data;
}
