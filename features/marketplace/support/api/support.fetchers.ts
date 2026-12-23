import { apiClient } from "@/lib/api/client";
import type { CatalogWrite } from "@/features/marketplace/catalog";
import type {
  MarketplaceCancellation,
  MarketplaceComplaint,
  ProductRequestBody,
  ProductRequestCreated,
  ProductRequestDetail,
  ProductRequestSummary,
  RefundUpdate,
} from "@/features/marketplace/support/types/marketplace-support";

const json = { headers: { "Content-Type": "application/json" } };

export async function getProductRequests(status = "", member = ""): Promise<{ requests: ProductRequestSummary[] }> {
  const response = await apiClient.get<{ requests: ProductRequestSummary[] }>("/gym-marketplace/product-requests", {
    params: {
      ...(status.length > 0 ? { status } : {}),
      ...(member.length > 0 ? { member } : {}),
    },
  });
  return response.data;
}

export async function createProductRequest(body: ProductRequestBody): Promise<ProductRequestCreated> {
  const response = await apiClient.post<ProductRequestCreated>("/gym-marketplace/product-requests", body, json);
  return response.data;
}

export async function getProductRequest(requestId: string): Promise<ProductRequestDetail> {
  const response = await apiClient.get<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}`);
  return response.data;
}

export async function updateProductRequestStatus(
  requestId: string,
  body: { status: string; reason?: string; duplicateOfId?: string },
): Promise<ProductRequestDetail> {
  const response = await apiClient.post<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}/status`, body, json);
  return response.data;
}

export async function addProductRequestNote(requestId: string, note: string): Promise<ProductRequestDetail> {
  const response = await apiClient.post<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}/notes`, { note }, json);
  return response.data;
}

export async function flagProductRequest(requestId: string, reason: string): Promise<ProductRequestDetail> {
  const response = await apiClient.post<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}/flag`, { reason }, json);
  return response.data;
}

export async function uploadProductRequestImage(requestId: string, file: File): Promise<ProductRequestDetail> {
  const body = new FormData();
  body.append("image", file);
  const response = await apiClient.post<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}/images`, body);
  return response.data;
}

export async function getProductRequestImage(requestId: string, imageId: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/gym-marketplace/product-requests/${requestId}/images/${imageId}`, { responseType: "blob" });
  return response.data;
}

export async function linkProductRequest(requestId: string, productId: string): Promise<ProductRequestDetail> {
  const response = await apiClient.post<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}/link-product`, { productId }, json);
  return response.data;
}

export async function createProductFromRequest(requestId: string, body: CatalogWrite): Promise<ProductRequestDetail> {
  const response = await apiClient.post<ProductRequestDetail>(`/gym-marketplace/product-requests/${requestId}/product`, body, json);
  return response.data;
}

export async function getCancellations(status = ""): Promise<{ cancellations: MarketplaceCancellation[] }> {
  const response = await apiClient.get<{ cancellations: MarketplaceCancellation[] }>("/gym-marketplace/cancellations", {
    params: status.length > 0 ? { status } : {},
  });
  return response.data;
}

export async function createCancellation(body: { reservationId: string; reason: string; note?: string }): Promise<{ id: string; requestNumber: string; status: string; reservationId: string }> {
  const response = await apiClient.post<{ id: string; requestNumber: string; status: string; reservationId: string }>("/gym-marketplace/cancellations", body, json);
  return response.data;
}

export async function updateCancellationStatus(cancellationId: string, body: { status: string; reason?: string }): Promise<MarketplaceCancellation> {
  const response = await apiClient.post<MarketplaceCancellation>(`/gym-marketplace/cancellations/${cancellationId}/status`, body, json);
  return response.data;
}

export async function updateRefund(cancellationId: string, body: RefundUpdate): Promise<MarketplaceCancellation> {
  const response = await apiClient.post<MarketplaceCancellation>(`/gym-marketplace/cancellations/${cancellationId}/refund`, body, json);
  return response.data;
}

export async function uploadRefundScreenshot(cancellationId: string, file: File): Promise<MarketplaceCancellation> {
  const body = new FormData();
  body.append("screenshot", file);
  const response = await apiClient.post<MarketplaceCancellation>(`/gym-marketplace/cancellations/${cancellationId}/refund-screenshot`, body);
  return response.data;
}

export async function getComplaints(): Promise<{ complaints: MarketplaceComplaint[] }> {
  const response = await apiClient.get<{ complaints: MarketplaceComplaint[] }>("/gym-marketplace/complaints");
  return response.data;
}

export async function createComplaint(body: { memberId: string; reservationId?: string; category: string; description: string }): Promise<MarketplaceComplaint> {
  const response = await apiClient.post<MarketplaceComplaint>("/gym-marketplace/complaints", body, json);
  return response.data;
}

export async function addComplaintNote(complaintId: string, note: string): Promise<MarketplaceComplaint> {
  const response = await apiClient.post<MarketplaceComplaint>(`/gym-marketplace/complaints/${complaintId}/notes`, { note }, json);
  return response.data;
}

export async function uploadComplaintImage(complaintId: string, file: File): Promise<MarketplaceComplaint> {
  const body = new FormData();
  body.append("image", file);
  const response = await apiClient.post<MarketplaceComplaint>(`/gym-marketplace/complaints/${complaintId}/images`, body);
  return response.data;
}

export async function getAdminComplaints(): Promise<{ complaints: MarketplaceComplaint[] }> {
  const response = await apiClient.get<{ complaints: MarketplaceComplaint[] }>("/marketplace/complaints");
  return response.data;
}

export async function updateAdminComplaintStatus(complaintId: string, body: { status: string; resolution?: string }): Promise<MarketplaceComplaint> {
  const response = await apiClient.post<MarketplaceComplaint>(`/marketplace/complaints/${complaintId}/status`, body, json);
  return response.data;
}

export async function addAdminComplaintNote(complaintId: string, note: string): Promise<MarketplaceComplaint> {
  const response = await apiClient.post<MarketplaceComplaint>(`/marketplace/complaints/${complaintId}/notes`, { note }, json);
  return response.data;
}
