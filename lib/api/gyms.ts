import { ApiError, apiClient } from "@/lib/api/client";
import type {
  Gym,
  PendingGymsResponse,
  UpdateGymProfileRequest,
  UpdateGymSetupRequest,
} from "@/types/gym";

export async function createGym(): Promise<Gym> {
  const response = await apiClient.post<Gym>("/gyms");
  return response.data;
}

export async function getMyGym(): Promise<Gym | null> {
  try {
    const response = await apiClient.get<Gym>("/gyms/me");
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      return null;
    }
    throw error;
  }
}

export async function updateGymProfile(body: UpdateGymProfileRequest): Promise<Gym> {
  const response = await apiClient.patch<Gym>("/gyms/me/profile", body);
  return response.data;
}

export async function updateGymSetup(body: UpdateGymSetupRequest): Promise<Gym> {
  const response = await apiClient.patch<Gym>("/gyms/me/setup", body);
  return response.data;
}

export async function completeGymSetup(): Promise<Gym> {
  const response = await apiClient.post<Gym>("/gyms/me/complete-setup");
  return response.data;
}

/** The client sets the multipart boundary. Do not set Content-Type. */
export async function uploadGymLogo(file: File): Promise<Gym> {
  const body = new FormData();
  body.append("logo", file);
  const response = await apiClient.post<Gym>("/gyms/me/logo", body);
  return response.data;
}

export async function getPendingGyms(): Promise<PendingGymsResponse> {
  const response = await apiClient.get<PendingGymsResponse>("/gyms/pending");
  return response.data;
}

export async function activateGym(id: string): Promise<Gym> {
  const response = await apiClient.post<Gym>(`/gyms/${id}/activate`);
  return response.data;
}
