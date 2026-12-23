"use client";

import { useQuery } from "@tanstack/react-query";
import { sellerProfileQuery, sellerQrQuery } from "@/features/marketplace/seller/api/seller.queries";

export function useSellerProfile(enabled = true) {
  return useQuery({ ...sellerProfileQuery(), enabled });
}

export function useSellerQr(enabled: boolean) {
  return useQuery({ ...sellerQrQuery(), enabled });
}
