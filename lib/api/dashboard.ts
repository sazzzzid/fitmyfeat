import { apiClient } from "@/lib/api/client";
import type { DashboardActivity, OperationsDashboard, PlatformStats } from "@/types/dashboard";

export async function getDashboardOperations(): Promise<OperationsDashboard> {
  const response = await apiClient.get<OperationsDashboard>("/dashboard/operations");
  return response.data;
}

export async function getDashboard(): Promise<PlatformStats> {
  const response = await apiClient.get<PlatformStats>("/dashboard");
  return response.data;
}

/** Event counts for an inclusive range. `from` and `to` are required `YYYY-MM-DD`. */
export async function getDashboardActivity(from: string, to: string): Promise<DashboardActivity> {
  const response = await apiClient.get<DashboardActivity>("/dashboard/activity", { params: { from, to } });
  return response.data;
}
