import { apiClient } from "@/lib/api/client";
import type { GymMarketplaceAction } from "@/lib/marketplace/rules";
import type {
  GymEligibilityDetail,
  GymEligibilityList,
  GymMarketplaceStatus,
  MarketplaceCategory,
  MarketplaceCategoryList,
  MarketplaceHistory,
  MarketplaceProduct,
  MarketplaceProductList,
  MarketplaceReservation,
  MarketplaceReservationList,
  MarketplaceSettings,
} from "@/types/marketplace";

export async function getMarketplaceSettings(): Promise<MarketplaceSettings> {
  const response = await apiClient.get<MarketplaceSettings>("/marketplace/settings");
  return response.data;
}

export async function updateMarketplaceSettings(body: {
  enabled?: boolean;
  advancePercent?: number;
  reason: string;
}): Promise<MarketplaceSettings> {
  const response = await apiClient.put<MarketplaceSettings>("/marketplace/settings", body);
  return response.data;
}

export async function getMarketplaceGyms(): Promise<GymEligibilityList> {
  const response = await apiClient.get<GymEligibilityList>("/marketplace/gyms");
  return response.data;
}

export async function getMarketplaceGym(gymId: string): Promise<GymEligibilityDetail> {
  const response = await apiClient.get<GymEligibilityDetail>(`/marketplace/gyms/${gymId}`);
  return response.data;
}

export async function updateGymMarketplace(
  gymId: string,
  action: GymMarketplaceAction,
  reason: string,
): Promise<GymEligibilityDetail> {
  const response = await apiClient.post<GymEligibilityDetail>(`/marketplace/gyms/${gymId}/${action}`, { reason });
  return response.data;
}

export async function getMarketplaceHistory(gymId: string): Promise<MarketplaceHistory> {
  const response = await apiClient.get<MarketplaceHistory>("/marketplace/history", {
    params: gymId.length > 0 ? { gymId } : {},
  });
  return response.data;
}

export async function getMarketplaceCategories(): Promise<MarketplaceCategoryList> {
  const response = await apiClient.get<MarketplaceCategoryList>("/marketplace/categories");
  return response.data;
}

export async function createMarketplaceCategory(name: string): Promise<MarketplaceCategory> {
  const response = await apiClient.post<MarketplaceCategory>("/marketplace/categories", { name });
  return response.data;
}

export async function updateMarketplaceCategory(
  categoryId: string,
  body: { name?: string; isActive?: boolean; requiresApproval?: boolean; restricted?: boolean },
): Promise<MarketplaceCategory> {
  const response = await apiClient.patch<MarketplaceCategory>(`/marketplace/categories/${categoryId}`, body);
  return response.data;
}

export async function getGymMarketplace(): Promise<GymMarketplaceStatus> {
  const response = await apiClient.get<GymMarketplaceStatus>("/gym-marketplace");
  return response.data;
}

export async function getGymMarketplaceCategories(): Promise<MarketplaceCategoryList> {
  const response = await apiClient.get<MarketplaceCategoryList>("/gym-marketplace/categories");
  return response.data;
}

export async function getGymMarketplaceProducts(): Promise<MarketplaceProductList> {
  const response = await apiClient.get<MarketplaceProductList>("/gym-marketplace/products");
  return response.data;
}

export async function createGymMarketplaceProduct(body: { name: string; categoryId: string }): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>("/gym-marketplace/products", body);
  return response.data;
}

export async function updateGymMarketplaceProduct(
  productId: string,
  body: { name?: string; categoryId?: string },
): Promise<MarketplaceProduct> {
  const response = await apiClient.patch<MarketplaceProduct>(`/gym-marketplace/products/${productId}`, body);
  return response.data;
}

export async function publishGymMarketplaceProduct(productId: string): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>(`/gym-marketplace/products/${productId}/publish`);
  return response.data;
}

export async function getGymMarketplaceReservations(): Promise<MarketplaceReservationList> {
  const response = await apiClient.get<MarketplaceReservationList>("/gym-marketplace/reservations");
  return response.data;
}

export async function cancelGymMarketplaceReservation(reservationId: string): Promise<MarketplaceReservation> {
  const response = await apiClient.post<MarketplaceReservation>(`/gym-marketplace/reservations/${reservationId}/cancel`);
  return response.data;
}
