import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const catalogKeys = {
  marketplaceCategories: [...queryKeyRoots.marketplace, "categories"] as const,
  adminCatalogProducts: (status = "") => [...queryKeyRoots.marketplace, "products", status] as const,
  productPolicies: [...queryKeyRoots.marketplace, "product-policies"] as const,
  productReports: [...queryKeyRoots.marketplace, "product-reports"] as const,
  gymMarketplaceCategories: [...queryKeyRoots.gymMarketplace, "categories"] as const,
  gymMarketplaceProducts: [...queryKeyRoots.gymMarketplace, "products"] as const,
};
