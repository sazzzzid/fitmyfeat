import { queryOptions } from "@tanstack/react-query";
import { getGymMarketplaceAddon, getMarketplaceAddon, getMarketplaceGymAddon, getMarketplaceGymAddonHistory } from "@/features/marketplace/addon/api/addon.fetchers";
import { addonKeys } from "@/features/marketplace/addon/api/addon.keys";
import { isStatus } from "@/lib/api/client";

export function marketplaceAddonQuery() {
  return queryOptions({
    queryKey: addonKeys.marketplaceAddon,
    queryFn: getMarketplaceAddon,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
}

export function marketplaceGymAddonQuery(gymId: string) {
  return queryOptions({
    queryKey: addonKeys.marketplaceGymAddon(gymId),
    queryFn: () => getMarketplaceGymAddon(gymId),
  });
}

export function marketplaceGymAddonHistoryQuery(gymId: string) {
  return queryOptions({
    queryKey: addonKeys.marketplaceGymAddonHistory(gymId),
    queryFn: () => getMarketplaceGymAddonHistory(gymId),
  });
}

export function gymMarketplaceAddonQuery() {
  return queryOptions({
    queryKey: addonKeys.gymMarketplaceAddon,
    queryFn: getGymMarketplaceAddon,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
}
