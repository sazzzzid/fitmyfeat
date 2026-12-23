import { apiClient } from "@/lib/api/client";
import type { DashboardActivity, PlatformStats } from "@/features/admin-dashboard/types/dashboard";

export async function getDashboard(): Promise<PlatformStats> {
  const response = await apiClient.get<PlatformStats>("/dashboard");
  return response.data;
}

/** Event counts for an inclusive range. `from` and `to` are required `YYYY-MM-DD`. */
export async function getDashboardActivity(from: string, to: string): Promise<DashboardActivity> {
  const response = await apiClient.get<DashboardActivity>("/dashboard/activity", { params: { from, to } });
  return response.data;
}
