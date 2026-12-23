import { ApiError, apiClient } from "@/lib/api/client";
import { collectPages, pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type { SubscriptionStatus } from "@/constants/permissions";
import type {
  AdminSubscription,
  MySubscriptionResponse,
  OrganizationSubscription,
  OrganizationSubscriptionChange,
  OrganizationSubscriptionHistory,
  SelectPlanRequest,
  Subscription,
  SubscriptionsResponse,
} from "@/features/subscriptions/types/subscription";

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

/** `q` matches gym name and owner email and is omitted when blank. One page. */
export async function getSubscriptions(
  status?: SubscriptionStatus,
  query?: string,
  cursor?: string,
): Promise<SubscriptionsResponse> {
  const q = query?.trim();
  const response = await apiClient.get<unknown>("/subscriptions", {
    params: pageParams({ status, q }, pageCursor(cursor)),
  });
  const page = parsePage<AdminSubscription>(response.data, "subscriptions");
  return { subscriptions: page.items, nextCursor: page.nextCursor };
}

/** Every subscription. The admin dashboard counts use this. The table uses `getSubscriptions`. */
export async function collectSubscriptions(
  status?: SubscriptionStatus,
  query?: string,
): Promise<SubscriptionsResponse> {
  const subscriptions = await collectPages(async (cursor) => {
    const page = await getSubscriptions(status, query, cursor);
    return { items: page.subscriptions, nextCursor: page.nextCursor };
  });
  return { subscriptions };
}

export async function getOrganizationSubscriptions(organizationId: string): Promise<OrganizationSubscriptionHistory> {
  const response = await apiClient.get<OrganizationSubscriptionHistory>(
    `/organizations/${encodeURIComponent(organizationId)}/subscriptions`,
  );
  return response.data;
}

export async function assignOrganizationPlan(
  organizationId: string,
  planCode: string,
  trial: boolean,
): Promise<OrganizationSubscription> {
  const response = await apiClient.post<OrganizationSubscription>(
    `/organizations/${encodeURIComponent(organizationId)}/subscription`,
    trial ? { planCode, trial: true } : { planCode },
  );
  return response.data;
}

export async function changeOrganizationPlan(
  organizationId: string,
  planCode: string,
): Promise<OrganizationSubscriptionChange> {
  const response = await apiClient.post<OrganizationSubscriptionChange>(
    `/organizations/${encodeURIComponent(organizationId)}/subscription/change`,
    { planCode },
  );
  return response.data;
}

export async function suspendOrganizationPlan(organizationId: string): Promise<OrganizationSubscription> {
  const response = await apiClient.post<OrganizationSubscription>(
    `/organizations/${encodeURIComponent(organizationId)}/subscription/suspend`,
  );
  return response.data;
}

export async function resumeOrganizationPlan(organizationId: string): Promise<OrganizationSubscription> {
  const response = await apiClient.post<OrganizationSubscription>(
    `/organizations/${encodeURIComponent(organizationId)}/subscription/resume`,
  );
  return response.data;
}

/** Activates a pending request, or renews an active subscription by one month. */
export async function markSubscriptionPaid(id: string): Promise<AdminSubscription> {
  const response = await apiClient.post<AdminSubscription>(`/subscriptions/${encodeURIComponent(id)}/mark-paid`);
  return response.data;
}
