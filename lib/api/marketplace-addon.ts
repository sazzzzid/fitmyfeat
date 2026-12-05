import { apiClient } from "@/lib/api/client";
import type { AddonBillingInterval } from "@/types/marketplace-addon";
import type {
  CreateMarketplaceAddonBody,
  MarketplaceAddonCatalog,
  MarketplaceAddonHistory,
  MarketplaceAddonView,
  UpdateMarketplaceAddonBody,
} from "@/types/marketplace-addon";

export async function getMarketplaceAddon(): Promise<MarketplaceAddonCatalog> {
  const response = await apiClient.get<MarketplaceAddonCatalog>("/marketplace/addon");
  return response.data;
}

export async function createMarketplaceAddon(body: CreateMarketplaceAddonBody): Promise<MarketplaceAddonCatalog> {
  const response = await apiClient.post<MarketplaceAddonCatalog>("/marketplace/addon", body);
  return response.data;
}

export async function updateMarketplaceAddon(body: UpdateMarketplaceAddonBody): Promise<MarketplaceAddonCatalog> {
  const response = await apiClient.patch<MarketplaceAddonCatalog>("/marketplace/addon", body);
  return response.data;
}

export async function getMarketplaceGymAddon(gymId: string): Promise<MarketplaceAddonView> {
  const response = await apiClient.get<MarketplaceAddonView>(`/marketplace/gyms/${gymId}/addon`);
  return response.data;
}

export async function assignMarketplaceAddon(
  gymId: string,
  body: { billingInterval: AddonBillingInterval; reason: string },
): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/assign`, body);
}

export async function markMarketplaceAddonPaid(gymId: string, reason: string): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/mark-paid`, { reason });
}

export async function renewMarketplaceAddon(gymId: string, reason: string): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/renew`, { reason });
}

export async function suspendMarketplaceAddon(gymId: string, reason: string): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/suspend`, { reason });
}

export async function reactivateMarketplaceAddon(gymId: string, reason: string): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/reactivate`, { reason });
}

export async function revokeMarketplaceAddon(gymId: string, reason: string): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/revoke`, { reason });
}

export async function grantComplimentaryMarketplaceAddon(
  gymId: string,
  body: { expiresAt: string; reason: string },
): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/complimentary`, body);
}

export async function startMarketplaceAddonTrial(gymId: string, reason: string): Promise<void> {
  await apiClient.post(`/marketplace/gyms/${gymId}/addon/trial`, { reason });
}

export async function getMarketplaceGymAddonHistory(gymId: string): Promise<MarketplaceAddonHistory> {
  const response = await apiClient.get<MarketplaceAddonHistory>(`/marketplace/gyms/${gymId}/addon/history`);
  return response.data;
}

export async function getGymMarketplaceAddon(): Promise<MarketplaceAddonView> {
  const response = await apiClient.get<MarketplaceAddonView>("/gym-marketplace/addon");
  return response.data;
}

export async function requestGymMarketplaceAddon(billingInterval: AddonBillingInterval): Promise<MarketplaceAddonView> {
  const response = await apiClient.post<MarketplaceAddonView>("/gym-marketplace/addon/request", { billingInterval });
  return response.data;
}

export async function startGymMarketplaceAddonTrial(): Promise<MarketplaceAddonView> {
  const response = await apiClient.post<MarketplaceAddonView>("/gym-marketplace/addon/trial");
  return response.data;
}
