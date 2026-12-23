import { apiClient, publicApiClient } from "@/lib/api/client";
import type { GymWebsite, WebsiteTemplateList } from "@/types/gym-website-host";
import type { GymWebsiteEditor, PublicGymPage, WebsiteContent, WebsiteImage, WebsiteQuote } from "@/features/gym-website/types/gym-website";

export async function getMyWebsite(): Promise<GymWebsiteEditor> {
  const response = await apiClient.get<GymWebsiteEditor>("/gyms/me/website");
  return response.data;
}

export async function saveWebsiteContent(body: Partial<WebsiteContent>): Promise<WebsiteContent> {
  const response = await apiClient.put<WebsiteContent>("/gyms/me/website/content", body);
  return response.data;
}

export async function getMyWebsiteTemplates(): Promise<WebsiteTemplateList> {
  const response = await apiClient.get<WebsiteTemplateList>("/gyms/me/website/templates");
  return response.data;
}

export async function chooseWebsiteTemplate(templateCode: string): Promise<GymWebsite> {
  const response = await apiClient.put<GymWebsite>("/gyms/me/website/template", { templateCode });
  return response.data;
}

export async function publishWebsite(): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>("/gyms/me/website/publish");
  return response.data;
}

export async function unpublishWebsite(): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>("/gyms/me/website/unpublish");
  return response.data;
}

export async function mapMyDomain(domain: string): Promise<GymWebsite> {
  const response = await apiClient.put<GymWebsite>("/gyms/me/website/domain", { domain });
  return response.data;
}

export async function verifyMyDomain(): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>("/gyms/me/website/domain/verify");
  return response.data;
}

export async function activateMyDomain(): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>("/gyms/me/website/domain/activate");
  return response.data;
}

export async function deactivateMyDomain(): Promise<GymWebsite> {
  const response = await apiClient.post<GymWebsite>("/gyms/me/website/domain/deactivate");
  return response.data;
}

export async function removeMyDomain(): Promise<GymWebsite> {
  const response = await apiClient.delete<GymWebsite>("/gyms/me/website/domain");
  return response.data;
}

export async function uploadGalleryImage(file: File): Promise<WebsiteImage> {
  const body = new FormData();
  body.append("image", file);
  const response = await apiClient.post<WebsiteImage>("/gyms/me/website/gallery", body);
  return response.data;
}

export async function getOwnedGalleryImage(id: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/gyms/me/website/gallery/${encodeURIComponent(id)}`, { responseType: "blob" });
  return response.data;
}

export async function deleteGalleryImage(id: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/gyms/me/website/gallery/${encodeURIComponent(id)}`);
  return response.data;
}

export async function addTestimonial(body: { name: string; quote: string }): Promise<WebsiteQuote> {
  const response = await apiClient.post<WebsiteQuote>("/gyms/me/website/testimonials", body);
  return response.data;
}

export async function deleteTestimonial(id: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/gyms/me/website/testimonials/${encodeURIComponent(id)}`);
  return response.data;
}

/** Public. Sent without the session cookie. */
export async function getPublicWebsite(subdomain: string): Promise<PublicGymPage> {
  const response = await publicApiClient.get<PublicGymPage>(`/website-pages/${encodeURIComponent(subdomain)}`);
  return response.data;
}

/** Public. Sent without the session cookie. */
export async function getPublicGalleryImage(subdomain: string, id: string): Promise<Blob> {
  const response = await publicApiClient.get<Blob>(
    `/website-pages/${encodeURIComponent(subdomain)}/gallery/${encodeURIComponent(id)}`,
    { responseType: "blob" },
  );
  return response.data;
}
