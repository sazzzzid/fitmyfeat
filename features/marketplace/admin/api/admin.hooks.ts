"use client";

import { useQuery } from "@tanstack/react-query";
import { marketplaceGymsQuery, marketplaceHistoryQuery, marketplaceSettingsQuery } from "@/features/marketplace/admin/api/admin.queries";

export function useMarketplaceGyms() {
  return useQuery(marketplaceGymsQuery());
}

export function useMarketplaceHistory(gymId: string) {
  return useQuery(marketplaceHistoryQuery(gymId));
}

export function useMarketplaceSettings() {
  return useQuery(marketplaceSettingsQuery());
}
