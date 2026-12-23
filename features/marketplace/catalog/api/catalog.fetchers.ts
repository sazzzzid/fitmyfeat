import { apiClient } from "@/lib/api/client";
import type {
  MarketplaceCategory,
  MarketplaceCategoryList,
  MarketplaceProduct,
  MarketplaceProductList,
  MarketplaceProductStatus,
} from "@/features/marketplace/shared";

export interface ProductImageUpload {
  id: string;
  contentType: string;
  sizeBytes: number;
  sortOrder: number;
}

export interface AdminCatalogProduct {
  id: string;
  gymId: string;
  gymName: string;
  categoryName: string;
  name: string;
  sku: string | null;
  status: MarketplaceProductStatus;
  sellingPricePaise: number;
  quantity: number;
}

export interface ProductPolicy {
  id: string;
  kind: "claim" | "prohibited_word";
  phrase: string;
  isActive: boolean;
}

export interface ProductReport {
  id: string;
  productId: string;
  gymId: string;
  productName: string;
  reason: string;
  createdAt: string;
}

export interface CatalogWriteBody {
  name?: string;
  categoryId?: string;
  sku?: string;
  regularPricePaise?: number;
  sellingPricePaise?: number;
  quantity?: number;
  brand?: string | null;
  description?: string | null;
  pickupLocation?: string | null;
  availability?: boolean;
  nonDiscounted?: boolean;
  variants?: { name: string; value: string }[];
  foodCompliance?: boolean;
  manufacturer?: string | null;
  batchNumber?: string | null;
  fssaiLicense?: string | null;
  expiryOn?: string | null;
}

export async function createCatalogProduct(body: CatalogWriteBody): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>("/gym-marketplace/products", body);
  return response.data;
}

export async function updateCatalogProduct(productId: string, body: CatalogWriteBody): Promise<MarketplaceProduct> {
  const response = await apiClient.patch<MarketplaceProduct>(`/gym-marketplace/products/${productId}`, body);
  return response.data;
}

export async function publishCatalogProduct(productId: string): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>(`/gym-marketplace/products/${productId}/publish`);
  return response.data;
}

export async function pauseCatalogProduct(productId: string): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>(`/gym-marketplace/products/${productId}/pause`);
  return response.data;
}

export async function resumeCatalogProduct(productId: string): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>(`/gym-marketplace/products/${productId}/resume`);
  return response.data;
}

export async function archiveCatalogProduct(productId: string): Promise<MarketplaceProduct> {
  const response = await apiClient.post<MarketplaceProduct>(`/gym-marketplace/products/${productId}/archive`);
  return response.data;
}

export async function uploadCatalogImage(productId: string, file: File): Promise<ProductImageUpload> {
  const body = new FormData();
  body.append("image", file);
  const response = await apiClient.post<ProductImageUpload>(`/gym-marketplace/products/${productId}/images`, body);
  return response.data;
}

export async function removeCatalogImage(productId: string, imageId: string): Promise<{ id: string; removed: true }> {
  const response = await apiClient.delete<{ id: string; removed: true }>(`/gym-marketplace/products/${productId}/images/${imageId}`);
  return response.data;
}

export async function getAdminCatalogProducts(status = ""): Promise<{ products: AdminCatalogProduct[] }> {
  const response = await apiClient.get<{ products: AdminCatalogProduct[] }>("/marketplace/products", {
    params: status.length > 0 ? { status } : {},
  });
  return response.data;
}

export async function reviewAdminCatalogProduct(
  productId: string,
  action: "approve" | "reject" | "suspend" | "reinstate",
  reason: string,
): Promise<{ id: string; status: MarketplaceProductStatus; rejectionReason: string | null }> {
  const response = await apiClient.post<{ id: string; status: MarketplaceProductStatus; rejectionReason: string | null }>(
    `/marketplace/products/${productId}/${action}`,
    { reason },
  );
  return response.data;
}

export async function reportAdminCatalogProduct(productId: string, reason: string): Promise<{ id: string; productId: string; reason: string; createdAt: string }> {
  const response = await apiClient.post<{ id: string; productId: string; reason: string; createdAt: string }>(
    `/marketplace/products/${productId}/reports`,
    { reason },
  );
  return response.data;
}

export async function requestCatalogDocuments(productId: string, reason: string): Promise<{ id: string; productId: string; message: string; status: "open" }> {
  const response = await apiClient.post<{ id: string; productId: string; message: string; status: "open" }>(
    `/marketplace/products/${productId}/document-requests`,
    { reason },
  );
  return response.data;
}

export async function getProductPolicies(): Promise<{ policies: ProductPolicy[] }> {
  const response = await apiClient.get<{ policies: ProductPolicy[] }>("/marketplace/product-policies");
  return response.data;
}

export async function createProductPolicy(body: { kind: "claim" | "prohibited_word"; phrase: string; reason: string }): Promise<ProductPolicy> {
  const response = await apiClient.post<ProductPolicy>("/marketplace/product-policies", body);
  return response.data;
}

export async function updateProductPolicy(policyId: string, body: { isActive: boolean; reason: string }): Promise<ProductPolicy> {
  const response = await apiClient.patch<ProductPolicy>(`/marketplace/product-policies/${policyId}`, body);
  return response.data;
}

export async function getProductReports(): Promise<{ reports: ProductReport[] }> {
  const response = await apiClient.get<{ reports: ProductReport[] }>("/marketplace/product-reports");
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

export async function getGymMarketplaceCategories(): Promise<MarketplaceCategoryList> {
  const response = await apiClient.get<MarketplaceCategoryList>("/gym-marketplace/categories");
  return response.data;
}

export async function getGymMarketplaceProducts(): Promise<MarketplaceProductList> {
  const response = await apiClient.get<MarketplaceProductList>("/gym-marketplace/products");
  return response.data;
}
