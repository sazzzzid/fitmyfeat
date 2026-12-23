import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const marketingKeys = {
  marketing: queryKeyRoots.marketing,
  marketingOffers: [...queryKeyRoots.marketing, "offers"] as const,
  marketingCoupons: [...queryKeyRoots.marketing, "coupons"] as const,
  marketingCampaigns: [...queryKeyRoots.marketing, "campaigns"] as const,
  marketingLoyalty: [...queryKeyRoots.marketing, "loyalty"] as const,
};
