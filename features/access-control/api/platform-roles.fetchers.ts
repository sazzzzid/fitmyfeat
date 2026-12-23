import { apiClient } from "@/lib/api/client";
import type {
  CreatePlatformRoleRequest,
  PermissionGroup,
  PermissionGroupList,
  PlatformRole,
  PlatformRoleAudit,
  PlatformRoleList,
  UpdatePlatformRoleRequest,
} from "@/features/access-control/types/platform-role";

export async function getPlatformRoles(): Promise<PlatformRoleList> {
  const response = await apiClient.get<PlatformRoleList>("/platform-roles");
  return response.data;
}

export async function createPlatformRole(body: CreatePlatformRoleRequest): Promise<PlatformRole> {
  const response = await apiClient.post<PlatformRole>("/platform-roles", body);
  return response.data;
}

export async function updatePlatformRole(name: string, body: UpdatePlatformRoleRequest): Promise<PlatformRole> {
  const response = await apiClient.patch<PlatformRole>(`/platform-roles/${encodeURIComponent(name)}`, body);
  return response.data;
}

export async function deletePlatformRole(name: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/platform-roles/${encodeURIComponent(name)}`);
  return response.data;
}

export async function setPlatformRolePermission(
  name: string,
  body: { permission: string; state: "enabled" | "disabled" },
): Promise<{ name: string; permissions: Record<string, "enabled" | "disabled"> }> {
  const response = await apiClient.put<{ name: string; permissions: Record<string, "enabled" | "disabled"> }>(
    `/platform-roles/${encodeURIComponent(name)}/permissions`,
    body,
  );
  return response.data;
}

export async function applyPermissionGroup(name: string, code: string): Promise<PlatformRole> {
  const response = await apiClient.post<PlatformRole>(
    `/platform-roles/${encodeURIComponent(name)}/groups/${encodeURIComponent(code)}`,
  );
  return response.data;
}

export async function getPermissionGroups(): Promise<PermissionGroupList> {
  const response = await apiClient.get<PermissionGroupList>("/permission-groups");
  return response.data;
}

export async function updatePermissionGroup(code: string, permissions: string[]): Promise<PermissionGroup> {
  const response = await apiClient.put<PermissionGroup>(`/permission-groups/${encodeURIComponent(code)}`, { permissions });
  return response.data;
}

export async function getPlatformRoleAudit(): Promise<PlatformRoleAudit> {
  const response = await apiClient.get<PlatformRoleAudit>("/platform-roles/audit");
  return response.data;
}
