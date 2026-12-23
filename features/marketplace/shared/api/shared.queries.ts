import { queryOptions } from "@tanstack/react-query";
import { getGymMarketplace } from "@/features/marketplace/shared/api/shared.fetchers";
import { marketplaceSharedKeys } from "@/features/marketplace/shared/api/shared.keys";

export function gymMarketplaceQuery() {
  return queryOptions({
    queryKey: marketplaceSharedKeys.gymMarketplace,
    queryFn: getGymMarketplace,
  });
}
