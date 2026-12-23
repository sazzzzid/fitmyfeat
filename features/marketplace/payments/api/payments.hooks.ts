"use client";

import { useQuery } from "@tanstack/react-query";
import { adminPaymentVerificationQuery, adminPaymentVerificationsQuery, paymentVerificationQuery, paymentVerificationsQuery } from "@/features/marketplace/payments/api/payments.queries";

export function useAdminPaymentVerifications() {
  return useQuery(adminPaymentVerificationsQuery());
}

export function useAdminPaymentVerification(reservationId: string, enabled: boolean) {
  return useQuery({ ...adminPaymentVerificationQuery(reservationId), enabled });
}

export function usePaymentVerifications() {
  return useQuery(paymentVerificationsQuery());
}

export function usePaymentVerification(reservationId: string, enabled: boolean) {
  return useQuery({ ...paymentVerificationQuery(reservationId), enabled });
}
