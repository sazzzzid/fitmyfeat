import { queryOptions } from "@tanstack/react-query";
import { getSellerProfile, getSellerQr } from "@/features/marketplace/seller/api/seller.fetchers";
import { sellerKeys } from "@/features/marketplace/seller/api/seller.keys";
import { isStatus } from "@/lib/api/client";

export function sellerProfileQuery() {
  return queryOptions({
    queryKey: sellerKeys.sellerProfile,
    queryFn: getSellerProfile,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404) && !isStatus(error, 409),
  });
}

export function sellerQrQuery() {
  return queryOptions({
    queryKey: sellerKeys.sellerQr,
    queryFn: getSellerQr,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
}
