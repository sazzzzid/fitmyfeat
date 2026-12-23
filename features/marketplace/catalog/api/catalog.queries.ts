import { queryOptions } from "@tanstack/react-query";
import { getAdminCatalogProducts, getGymMarketplaceCategories, getGymMarketplaceProducts, getMarketplaceCategories, getProductPolicies, getProductReports } from "@/features/marketplace/catalog/api/catalog.fetchers";
import { catalogKeys } from "@/features/marketplace/catalog/api/catalog.keys";

export function marketplaceCategoriesQuery() {
  return queryOptions({
    queryKey: catalogKeys.marketplaceCategories,
    queryFn: getMarketplaceCategories,
  });
}

export function productPoliciesQuery() {
  return queryOptions({
    queryKey: catalogKeys.productPolicies,
    queryFn: getProductPolicies,
  });
}

export function adminCatalogProductsQuery(status: string) {
  return queryOptions({
    queryKey: catalogKeys.adminCatalogProducts(status),
    queryFn: () => getAdminCatalogProducts(status),
  });
}

export function productReportsQuery() {
  return queryOptions({
    queryKey: catalogKeys.productReports,
    queryFn: getProductReports,
  });
}

export function gymMarketplaceProductsQuery() {
  return queryOptions({
    queryKey: catalogKeys.gymMarketplaceProducts,
    queryFn: getGymMarketplaceProducts,
  });
}

export function gymMarketplaceCategoriesQuery() {
  return queryOptions({
    queryKey: catalogKeys.gymMarketplaceCategories,
    queryFn: getGymMarketplaceCategories,
  });
}
