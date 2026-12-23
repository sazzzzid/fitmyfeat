"use client";

import { useQuery } from "@tanstack/react-query";
import { adminCatalogProductsQuery, gymMarketplaceCategoriesQuery, gymMarketplaceProductsQuery, marketplaceCategoriesQuery, productPoliciesQuery, productReportsQuery } from "@/features/marketplace/catalog/api/catalog.queries";

export function useMarketplaceCategories() {
  return useQuery(marketplaceCategoriesQuery());
}

export function useProductPolicies() {
  return useQuery(productPoliciesQuery());
}

export function useAdminCatalogProducts(status: string) {
  return useQuery(adminCatalogProductsQuery(status));
}

export function useProductReports() {
  return useQuery(productReportsQuery());
}

export function useGymMarketplaceProducts() {
  return useQuery(gymMarketplaceProductsQuery());
}

export function useGymMarketplaceCategories(enabled = true) {
  return useQuery({ ...gymMarketplaceCategoriesQuery(), enabled });
}
