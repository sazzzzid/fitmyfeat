import { apiClient } from "@/lib/api/client";
import type {
  GymBranchRequest,
  GymConfiguration,
  GymConfigurationUpdate,
  GymHolidayRequest,
} from "@/features/gym-setup/types/gym-configuration";

export async function getGymConfiguration(): Promise<GymConfiguration> {
  const response = await apiClient.get<GymConfiguration>("/gyms/me/configuration");
  return response.data;
}

export async function updateGymConfiguration(body: GymConfigurationUpdate): Promise<GymConfiguration> {
  const response = await apiClient.put<GymConfiguration>("/gyms/me/configuration", body);
  return response.data;
}

/** The client sets the multipart boundary. Do not set Content-Type. */
export async function uploadConfigurationLogo(file: File): Promise<GymConfiguration> {
  const body = new FormData();
  body.append("logo", file);
  const response = await apiClient.post<GymConfiguration>("/gyms/me/configuration/logo", body);
  return response.data;
}

export async function addGymHoliday(body: GymHolidayRequest): Promise<GymConfiguration> {
  const response = await apiClient.post<GymConfiguration>("/gyms/me/holidays", body);
  return response.data;
}

export async function deleteGymHoliday(id: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/gyms/me/holidays/${encodeURIComponent(id)}`);
  return response.data;
}

export async function addGymBranch(body: GymBranchRequest): Promise<GymConfiguration> {
  const response = await apiClient.post<GymConfiguration>("/gyms/me/branches", body);
  return response.data;
}

export async function deleteGymBranch(id: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/gyms/me/branches/${encodeURIComponent(id)}`);
  return response.data;
}
