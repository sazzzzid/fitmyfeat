import { apiClient } from "@/lib/api/client";
import type { GymMarketplaceStatus } from "@/features/marketplace/shared/types/marketplace";

export async function getGymMarketplace(): Promise<GymMarketplaceStatus> {
  const response = await apiClient.get<GymMarketplaceStatus>("/gym-marketplace");
  return response.data;
}
