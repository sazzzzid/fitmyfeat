import { queryOptions } from "@tanstack/react-query";
import { getCampaigns, getCoupons, getLoyalty, getMarketing, getOffers } from "@/features/marketing/api/marketing.fetchers";
import { marketingKeys } from "@/features/marketing/api/marketing.keys";

export function loyaltyQuery() {
  return queryOptions({
    queryKey: marketingKeys.marketingLoyalty,
    queryFn: getLoyalty,
  });
}

export function campaignsQuery() {
  return queryOptions({
    queryKey: marketingKeys.marketingCampaigns,
    queryFn: getCampaigns,
  });
}

export function offersQuery() {
  return queryOptions({
    queryKey: marketingKeys.marketingOffers,
    queryFn: getOffers,
  });
}

export function couponsQuery() {
  return queryOptions({
    queryKey: marketingKeys.marketingCoupons,
    queryFn: getCoupons,
  });
}

export function marketingSettingsQuery() {
  return queryOptions({
    queryKey: marketingKeys.marketing,
    queryFn: getMarketing,
  });
}
