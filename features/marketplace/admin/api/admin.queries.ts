import { queryOptions } from "@tanstack/react-query";
import { getMarketplaceGyms, getMarketplaceHistory, getMarketplaceSettings } from "@/features/marketplace/admin/api/admin.fetchers";
import { marketplaceAdminKeys } from "@/features/marketplace/admin/api/admin.keys";

export function marketplaceGymsQuery() {
  return queryOptions({
    queryKey: marketplaceAdminKeys.marketplaceGyms,
    queryFn: getMarketplaceGyms,
  });
}

export function marketplaceHistoryQuery(gymId: string) {
  return queryOptions({
    queryKey: marketplaceAdminKeys.marketplaceHistory(gymId),
    queryFn: () => getMarketplaceHistory(gymId),
  });
}

export function marketplaceSettingsQuery() {
  return queryOptions({
    queryKey: marketplaceAdminKeys.marketplaceSettings,
    queryFn: getMarketplaceSettings,
  });
}
