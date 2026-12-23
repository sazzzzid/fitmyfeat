"use client";

import { useQuery } from "@tanstack/react-query";
import { campaignsQuery, couponsQuery, loyaltyQuery, marketingSettingsQuery, offersQuery } from "@/features/marketing/api/marketing.queries";

export function useLoyalty() {
  return useQuery(loyaltyQuery());
}

export function useCampaigns() {
  return useQuery(campaignsQuery());
}

export function useOffers() {
  return useQuery(offersQuery());
}

export function useCoupons() {
  return useQuery(couponsQuery());
}

export function useMarketingSettings(enabled: boolean) {
  return useQuery({ ...marketingSettingsQuery(), enabled });
}
