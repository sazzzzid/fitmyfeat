import { apiClient } from "@/lib/api/client";
import { rupeeText } from "@/lib/format";
import type {
  AdminPaymentQueueItem,
  BankStatus,
  ManualUpiSubmission,
  PaymentVerification,
  PaymentVerificationList,
} from "@/features/marketplace/payments/types/marketplace-payment";

export async function getPaymentVerifications(): Promise<PaymentVerificationList> {
  const response = await apiClient.get<PaymentVerificationList>("/gym-marketplace/payment-verifications");
  return response.data;
}

export async function getPaymentVerification(reservationId: string): Promise<PaymentVerification> {
  const response = await apiClient.get<PaymentVerification>(`/gym-marketplace/reservations/${reservationId}/verification`);
  return response.data;
}

export async function submitManualUpiPayment(
  reservationId: string,
  body: ManualUpiSubmission,
  file?: File,
): Promise<PaymentVerification> {
  const url = `/gym-marketplace/reservations/${reservationId}/payment-proof`;
  if (!file) {
    const response = await apiClient.post<PaymentVerification>(url, body, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  }
  const form = new FormData();
  form.append("amount", rupeeText(body.amount));
  form.append("paidAt", body.paidAt);
  form.append("payerUpi", body.payerUpi);
  form.append("paidToUpi", body.paidToUpi);
  if (body.utr) {
    form.append("utr", body.utr);
  }
  if (body.comment) {
    form.append("comment", body.comment);
  }
  form.append("idempotencyKey", body.idempotencyKey);
  form.append("proof", file);
  const response = await apiClient.post<PaymentVerification>(url, form);
  return response.data;
}

export async function verifyManualUpiPayment(reservationId: string, bankStatus: BankStatus): Promise<PaymentVerification> {
  const response = await apiClient.post<PaymentVerification>(
    `/gym-marketplace/reservations/${reservationId}/verify`,
    { bankStatus },
    { headers: { "Content-Type": "application/json" } },
  );
  return response.data;
}

export async function rejectManualUpiPayment(reservationId: string, reason: string): Promise<PaymentVerification> {
  const response = await apiClient.post<PaymentVerification>(
    `/gym-marketplace/reservations/${reservationId}/reject`,
    { reason },
    { headers: { "Content-Type": "application/json" } },
  );
  return response.data;
}

export async function addPaymentNote(reservationId: string, note: string): Promise<PaymentVerification> {
  const response = await apiClient.post<PaymentVerification>(
    `/gym-marketplace/reservations/${reservationId}/payment-notes`,
    { note },
    { headers: { "Content-Type": "application/json" } },
  );
  return response.data;
}

export async function correctManualUpiPayment(
  reservationId: string,
  body: { reason: string; paidToUpi?: string },
): Promise<PaymentVerification> {
  const response = await apiClient.post<PaymentVerification>(
    `/gym-marketplace/reservations/${reservationId}/reconciliation`,
    body,
    { headers: { "Content-Type": "application/json" } },
  );
  return response.data;
}

export async function getAdminPaymentVerifications(): Promise<{ verifications: AdminPaymentQueueItem[] }> {
  const response = await apiClient.get<{ verifications: AdminPaymentQueueItem[] }>("/marketplace/payment-verifications");
  return response.data;
}

export async function getAdminPaymentVerification(reservationId: string): Promise<PaymentVerification> {
  const response = await apiClient.get<PaymentVerification>(`/marketplace/reservations/${reservationId}/verification`);
  return response.data;
}

export async function getAdminPaymentProof(proofId: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/marketplace/payment-proofs/${proofId}`, { responseType: "blob" });
  return response.data;
}
