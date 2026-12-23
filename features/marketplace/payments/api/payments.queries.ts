import { queryOptions } from "@tanstack/react-query";
import { getAdminPaymentVerification, getAdminPaymentVerifications, getPaymentVerification, getPaymentVerifications } from "@/features/marketplace/payments/api/payments.fetchers";
import { marketplacePaymentKeys } from "@/features/marketplace/payments/api/payments.keys";

export function adminPaymentVerificationsQuery() {
  return queryOptions({
    queryKey: marketplacePaymentKeys.adminPaymentVerifications,
    queryFn: getAdminPaymentVerifications,
  });
}

export function adminPaymentVerificationQuery(reservationId: string) {
  return queryOptions({
    queryKey: marketplacePaymentKeys.adminPaymentVerification(reservationId),
    queryFn: () => getAdminPaymentVerification(reservationId),
  });
}

export function paymentVerificationsQuery() {
  return queryOptions({
    queryKey: marketplacePaymentKeys.paymentVerifications,
    queryFn: getPaymentVerifications,
  });
}

export function paymentVerificationQuery(reservationId: string) {
  return queryOptions({
    queryKey: marketplacePaymentKeys.paymentVerification(reservationId),
    queryFn: () => getPaymentVerification(reservationId),
  });
}
