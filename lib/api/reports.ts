import { apiClient } from "@/lib/api/client";
import type { GymReports } from "@/types/reports";

export async function getReports(): Promise<GymReports> {
  const response = await apiClient.get<GymReports>("/reports");
  return response.data;
}
