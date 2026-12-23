"use client";

import { useQuery } from "@tanstack/react-query";
import { gymMarketplaceAddonQuery, marketplaceAddonQuery, marketplaceGymAddonHistoryQuery, marketplaceGymAddonQuery } from "@/features/marketplace/addon/api/addon.queries";

export function useMarketplaceAddon() {
  return useQuery(marketplaceAddonQuery());
}

export function useMarketplaceGymAddon(gymId: string, enabled: boolean) {
  return useQuery({ ...marketplaceGymAddonQuery(gymId), enabled });
}

export function useMarketplaceGymAddonHistory(gymId: string, enabled: boolean) {
  return useQuery({ ...marketplaceGymAddonHistoryQuery(gymId), enabled });
}

export function useGymMarketplaceAddon() {
  return useQuery(gymMarketplaceAddonQuery());
}
