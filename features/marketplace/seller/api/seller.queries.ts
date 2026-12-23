import { queryOptions } from "@tanstack/react-query";
import { getPaymentProof, getReservationUpiQr, getSellerProfile, getSellerQr } from "@/features/marketplace/seller/api/seller.fetchers";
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

/** Read through PrivateBlobImage, which adds its own retry rule. */
export function reservationUpiQrQuery(reservationId: string) {
  return queryOptions({
    queryKey: sellerKeys.reservationUpiQr(reservationId),
    queryFn: () => getReservationUpiQr(reservationId),
  });
}

/** Read through PrivateBlobImage, which adds its own retry rule. */
export function paymentProofQuery(proofId: string) {
  return queryOptions({
    queryKey: sellerKeys.paymentProof(proofId),
    queryFn: () => getPaymentProof(proofId),
  });
}
