import { apiClient } from "@/lib/api/client";
import { pageCursor, parsePage } from "@/lib/api/pages";
import { listOrganizations } from "@/features/organizations";
import type { WebsiteSettings, WebsiteSettingsUpdate } from "@/features/platform-website/types/website";
import type { GymWebsite, WebsiteTemplate, WebsiteTemplateList } from "@/types/gym-website-host";

export async function getWebsiteSettings(): Promise<WebsiteSettings> {
  const response = await apiClient.get<WebsiteSettings>("/website/settings");
  return response.data;
}

export async function updateWebsiteSettings(body: WebsiteSettingsUpdate): Promise<WebsiteSettings> {
  const response = await apiClient.put<WebsiteSettings>("/website/settings", body);
  return response.data;
}

export async function getWebsiteTemplates(): Promise<WebsiteTemplateList> {
  const response = await apiClient.get<WebsiteTemplateList>("/website/templates");
  return response.data;
}

export async function createWebsiteTemplate(body: { code: string; name: string }): Promise<WebsiteTemplate> {
  const response = await apiClient.post<WebsiteTemplate>("/website/templates", body);
  return response.data;
}

export async function updateWebsiteTemplate(
  code: string,
  body: { name?: string; isActive?: boolean },
): Promise<WebsiteTemplate> {
  const response = await apiClient.patch<WebsiteTemplate>(`/website/templates/${encodeURIComponent(code)}`, body);
  return response.data;
}

export async function deleteWebsiteTemplate(code: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/website/templates/${encodeURIComponent(code)}`);
  return response.data;
}

export async function listGymHostnames(cursor?: string): Promise<{
  gyms: { id: string; gymName: string | null; hostname: string | null }[];
  nextCursor: string | null;
}> {
  const page = parsePage<{ id: string; gymName: string | null }>(
    await listOrganizations({}, pageCursor(cursor)),
    "organizations",
  );
  const gyms = await Promise.all(
    page.items.map(async (organization) => {
      const website = await getOrganizationWebsite(organization.id);
      return { id: organization.id, gymName: organization.gymName, hostname: website.hostname };
    }),
  );
  return { gyms, nextCursor: page.nextCursor };
}

export async function getOrganizationWebsite(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.get<GymWebsite>(`/organizations/${encodeURIComponent(organizationId)}/website`);
  return response.data;
}

export async function setOrganizationSubdomain(organizationId: string, subdomain: string | null): Promise<GymWebsite> {
  const response = await apiClient.put<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/subdomain`,
    { subdomain },
  );
  return response.data;
}

export async function activateOrganizationSubdomain(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/subdomain/activate`,
  );
  return response.data;
}

export async function deactivateOrganizationSubdomain(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/subdomain/deactivate`,
  );
  return response.data;
}

export async function setOrganizationCustomDomain(organizationId: string, domain: string): Promise<GymWebsite> {
  const response = await apiClient.put<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/domain`,
    { domain },
  );
  return response.data;
}

export async function verifyOrganizationDomain(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/domain/verify`,
  );
  return response.data;
}

export async function activateOrganizationDomain(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/domain/activate`,
  );
  return response.data;
}

export async function deactivateOrganizationDomain(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/domain/deactivate`,
  );
  return response.data;
}

export async function removeOrganizationDomain(organizationId: string): Promise<GymWebsite> {
  const response = await apiClient.delete<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website/domain`,
  );
  return response.data;
}

export async function updateOrganizationWebsite(
  organizationId: string,
  body: { published?: boolean; templateCode?: string | null },
): Promise<GymWebsite> {
  const response = await apiClient.patch<GymWebsite>(
    `/organizations/${encodeURIComponent(organizationId)}/website`,
    body,
  );
  return response.data;
}
