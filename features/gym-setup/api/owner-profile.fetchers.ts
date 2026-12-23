import { apiClient } from "@/lib/api/client";
import type { OwnerProfile } from "@/features/gym-setup/types/owner";

export async function getOwnerProfile(): Promise<OwnerProfile> {
  const response = await apiClient.get<OwnerProfile>("/owner-profile");
  return response.data;
}

export async function updateOwnerProfile(profile: OwnerProfile): Promise<OwnerProfile> {
  const response = await apiClient.put<OwnerProfile>("/owner-profile", profile);
  return response.data;
}
