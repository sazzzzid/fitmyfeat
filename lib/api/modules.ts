import { apiClient } from "@/lib/api/client";
import type {
  ModuleCatalog,
  ModuleEffect,
  ModuleRollout,
  ModuleSettings,
  OrganizationModuleAccess,
  OrganizationModuleException,
  PlanModuleResult,
} from "@/types/module";

export async function getModules(): Promise<ModuleCatalog> {
  const response = await apiClient.get<ModuleCatalog>("/modules");
  return response.data;
}

export async function updateModule(
  code: string,
  body: { isActive?: boolean; rollout?: ModuleRollout },
): Promise<ModuleSettings> {
  const response = await apiClient.patch<ModuleSettings>(`/modules/${encodeURIComponent(code)}`, body);
  return response.data;
}

export async function setPlanModule(
  code: string,
  planCode: string,
  body: { enabled: boolean; usageLimit?: number | null },
): Promise<PlanModuleResult> {
  const response = await apiClient.put<PlanModuleResult>(
    `/modules/${encodeURIComponent(code)}/plans/${encodeURIComponent(planCode)}`,
    body,
  );
  return response.data;
}

export async function getOrganizationModules(organizationId: string): Promise<OrganizationModuleAccess> {
  const response = await apiClient.get<OrganizationModuleAccess>(
    `/organizations/${encodeURIComponent(organizationId)}/modules`,
  );
  return response.data;
}

export async function setOrganizationModule(
  organizationId: string,
  code: string,
  effect: ModuleEffect,
): Promise<OrganizationModuleException> {
  const response = await apiClient.put<OrganizationModuleException>(
    `/organizations/${encodeURIComponent(organizationId)}/modules/${encodeURIComponent(code)}`,
    { effect },
  );
  return response.data;
}

export async function clearOrganizationModule(organizationId: string, code: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(
    `/organizations/${encodeURIComponent(organizationId)}/modules/${encodeURIComponent(code)}`,
  );
  return response.data;
}
