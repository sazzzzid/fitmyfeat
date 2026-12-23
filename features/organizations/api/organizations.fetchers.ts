import { apiClient } from "@/lib/api/client";
import { pageParams } from "@/lib/api/pages";
import type {
  CreateOrganizationRequest,
  LifecycleAction,
  OrganizationBranches,
  OrganizationHistory,
  OrganizationList,
  OrganizationProfile,
  UpdateOrganizationRequest,
} from "@/features/organizations/types/organization";

export interface OrganizationListFilters {
  q?: string;
  status?: string;
  verified?: string;
}

export async function listOrganizations(
  filters: OrganizationListFilters,
  cursor?: string,
): Promise<OrganizationList> {
  const response = await apiClient.get<OrganizationList>("/organizations", {
    params: pageParams({ q: filters.q, status: filters.status, verified: filters.verified }, cursor),
  });
  return response.data;
}

export async function createOrganization(body: CreateOrganizationRequest): Promise<OrganizationProfile> {
  const response = await apiClient.post<OrganizationProfile>("/organizations", body);
  return response.data;
}

export async function getOrganization(id: string): Promise<OrganizationProfile> {
  const response = await apiClient.get<OrganizationProfile>(`/organizations/${id}`);
  return response.data;
}

export async function updateOrganization(id: string, body: UpdateOrganizationRequest): Promise<OrganizationProfile> {
  const response = await apiClient.patch<OrganizationProfile>(`/organizations/${id}`, body);
  return response.data;
}

export async function assignOrganizationOwner(id: string, ownerEmail: string): Promise<OrganizationProfile> {
  const response = await apiClient.put<OrganizationProfile>(`/organizations/${id}/owner`, { ownerEmail });
  return response.data;
}

export async function changeOrganizationStatus(id: string, action: LifecycleAction): Promise<OrganizationProfile> {
  const response = await apiClient.post<OrganizationProfile>(`/organizations/${id}/${action}`);
  return response.data;
}

export async function verifyOrganization(id: string): Promise<OrganizationProfile> {
  const response = await apiClient.post<OrganizationProfile>(`/organizations/${id}/verify`);
  return response.data;
}

export async function unverifyOrganization(id: string): Promise<OrganizationProfile> {
  const response = await apiClient.post<OrganizationProfile>(`/organizations/${id}/unverify`);
  return response.data;
}

export async function getOrganizationHistory(id: string, cursor?: string): Promise<OrganizationHistory> {
  const response = await apiClient.get<OrganizationHistory>(`/organizations/${id}/history`, {
    params: pageParams({}, cursor),
  });
  return response.data;
}

export async function getOrganizationBranches(id: string): Promise<OrganizationBranches> {
  const response = await apiClient.get<OrganizationBranches>(`/organizations/${id}/branches`);
  return response.data;
}
