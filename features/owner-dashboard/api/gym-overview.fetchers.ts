import { apiClient } from "@/lib/api/client";
import type { GymOverview } from "@/features/owner-dashboard/types/gym-overview";

export async function getGymOverview(): Promise<GymOverview> {
  const response = await apiClient.get<GymOverview>("/gym/overview");
  return response.data;
}
