import { apiClient } from "@/lib/api/client";
import type { AssignMembershipRequest, Member, MembershipPayment } from "@/features/members/types/member";

/** Starts the member's one membership. The member must not already have one. */
export async function assignMembership(memberId: string, body: AssignMembershipRequest): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/membership`, body);
  return response.data;
}

/** Extends the current period, or starts a new one when the membership has expired. Keeps the product: do not send `productId`. */
export async function renewMembership(memberId: string, payment: MembershipPayment): Promise<Member> {
  const response = await apiClient.post<Member>(
    `/members/${encodeURIComponent(memberId)}/membership/renew`,
    payment,
  );
  return response.data;
}

/** Starts the chosen product today. Unused days are dropped. */
export async function switchMembership(memberId: string, body: AssignMembershipRequest): Promise<Member> {
  const response = await apiClient.post<Member>(
    `/members/${encodeURIComponent(memberId)}/membership/switch`,
    body,
  );
  return response.data;
}

export async function freezeMembership(memberId: string): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/membership/freeze`);
  return response.data;
}

export async function unfreezeMembership(memberId: string): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/membership/unfreeze`);
  return response.data;
}

export async function leaveMember(memberId: string): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/leave`);
  return response.data;
}

export async function restoreMember(memberId: string): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/restore`);
  return response.data;
}
