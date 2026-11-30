import { apiClient } from "@/lib/api/client";
import type { RolesResponse } from "@/types/role";

export async function getRoles(): Promise<RolesResponse> {
  const response = await apiClient.get<RolesResponse>("/roles");
  return response.data;
}
