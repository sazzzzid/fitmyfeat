"use client";

import { useQuery } from "@tanstack/react-query";
import { gymMarketplaceQuery } from "@/features/marketplace/shared/api/shared.queries";

export function useGymMarketplace() {
  return useQuery(gymMarketplaceQuery());
}
