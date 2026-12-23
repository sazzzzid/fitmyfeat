import { apiClient } from "@/lib/api/client";
import type {
  CreateMembershipProductRequest,
  MembershipProduct,
  MembershipProductsResponse,
  UpdateMembershipProductRequest,
} from "@/features/members/types/membership-product";

export async function getMembershipProducts(): Promise<MembershipProductsResponse> {
  const response = await apiClient.get<MembershipProductsResponse>("/membership-products");
  return response.data;
}

export async function createMembershipProduct(body: CreateMembershipProductRequest): Promise<MembershipProduct> {
  const response = await apiClient.post<MembershipProduct>("/membership-products", body);
  return response.data;
}

export async function updateMembershipProduct(
  id: string,
  body: UpdateMembershipProductRequest,
): Promise<MembershipProduct> {
  const response = await apiClient.patch<MembershipProduct>(`/membership-products/${encodeURIComponent(id)}`, body);
  return response.data;
}
