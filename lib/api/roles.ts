import { apiClient } from "@/lib/api/client";
import type { CreateRoleRequest, Role, RolesResponse, UpdatePermissionRequest } from "@/types/role";

export async function getRoles(): Promise<RolesResponse> {
  const response = await apiClient.get<RolesResponse>("/roles");
  return response.data;
}

export async function createRole(body: CreateRoleRequest): Promise<Role> {
  const response = await apiClient.post<Role>("/roles", body);
  return response.data;
}

export async function updateRolePermission(body: UpdatePermissionRequest): Promise<Role> {
  const response = await apiClient.patch<Role>("/roles/permissions", body);
  return response.data;
}
