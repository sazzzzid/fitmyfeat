import { apiClient } from "@/lib/api/client";
import type { CreatePlanRequest, Plan, PlansResponse, UpdatePlanRequest } from "@/features/subscriptions/types/plan";

export async function getAvailablePlans(): Promise<PlansResponse> {
  const response = await apiClient.get<PlansResponse>("/plans");
  return response.data;
}

export async function getAllPlans(): Promise<PlansResponse> {
  const response = await apiClient.get<PlansResponse>("/plans/all");
  return response.data;
}

export async function createPlan(body: CreatePlanRequest): Promise<Plan> {
  const response = await apiClient.post<Plan>("/plans", body);
  return response.data;
}

export async function updatePlan(code: string, body: UpdatePlanRequest): Promise<Plan> {
  const response = await apiClient.patch<Plan>(`/plans/${encodeURIComponent(code)}`, body);
  return response.data;
}

export async function deletePlan(code: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/plans/${encodeURIComponent(code)}`);
  return response.data;
}
