import { apiClient } from "@/lib/api/client";
import type {
  QrTestBody,
  ReconciliationList,
  SellerProfile,
  SellerProfileBody,
} from "@/features/marketplace/seller/types/marketplace-seller";

export async function getSellerProfile(): Promise<SellerProfile> {
  const response = await apiClient.get<SellerProfile>("/gym-marketplace/seller-profile");
  return response.data;
}

export async function updateSellerProfile(body: SellerProfileBody): Promise<SellerProfile> {
  const response = await apiClient.put<SellerProfile>("/gym-marketplace/seller-profile", body);
  return response.data;
}

export async function uploadSellerQr(file: File, authorize: boolean): Promise<SellerProfile> {
  const body = new FormData();
  body.append("qr", file);
  if (authorize) {
    body.append("authorize", "true");
  }
  const response = await apiClient.post<SellerProfile>("/gym-marketplace/seller-profile/qr", body);
  return response.data;
}

export async function getSellerQr(): Promise<Blob> {
  const response = await apiClient.get<Blob>("/gym-marketplace/seller-profile/qr", { responseType: "blob" });
  return response.data;
}

export async function testSellerQr(body: QrTestBody): Promise<SellerProfile> {
  const response = await apiClient.post<SellerProfile>("/gym-marketplace/seller-profile/qr/test", body);
  return response.data;
}

export async function activateSellerProfile(authorize: boolean): Promise<SellerProfile> {
  const response = await apiClient.post<SellerProfile>("/gym-marketplace/seller-profile/activate", authorize ? { authorize: true } : {});
  return response.data;
}

export async function disableSellerProfile(authorize: boolean): Promise<SellerProfile> {
  const response = await apiClient.post<SellerProfile>("/gym-marketplace/seller-profile/disable", authorize ? { authorize: true } : {});
  return response.data;
}

export async function getReservationUpiQr(reservationId: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/gym-marketplace/reservations/${reservationId}/upi-qr`, { responseType: "blob" });
  return response.data;
}

export async function getPaymentProof(proofId: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/gym-marketplace/payment-proofs/${proofId}`, { responseType: "blob" });
  return response.data;
}

export async function getReconciliations(): Promise<ReconciliationList> {
  const response = await apiClient.get<ReconciliationList>("/gym-marketplace/reconciliations");
  return response.data;
}
