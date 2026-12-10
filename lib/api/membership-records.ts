import { apiClient } from "@/lib/api/client";
import type { AssignMembershipRequest, Member, MembershipPayment } from "@/types/member";
import type { AccountStatus } from "@/types/member";

export interface ExpiredMembership {
  memberId: string;
  fullName: string;
  contact: string | null;
  productName: string;
  currentPeriodEnd: string;
  accountStatus: AccountStatus;
}

export interface MembershipCancellation {
  id: string;
  fullName?: string;
  reason: string;
  status: "requested" | "approved" | "rejected";
  createdAt: string;
  decidedAt: string | null;
}

export interface MembershipPlanEvent {
  action: "assign" | "renew" | "switch";
  productName: string;
  price: number;
  paidOn: string;
  createdAt: string;
}

export interface MembershipHistory {
  plans: MembershipPlanEvent[];
  extensions: { days: number; createdAt: string }[];
  cancellations: MembershipCancellation[];
}

export interface MembershipExtensionResult {
  memberId: string;
  days: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  status: "active";
}

export async function getExpiredMemberships(): Promise<{ memberships: ExpiredMembership[] }> {
  const response = await apiClient.get<{ memberships: ExpiredMembership[] }>("/memberships/expired");
  return response.data;
}

export async function getMembershipCancellations(): Promise<{ cancellations: MembershipCancellation[] }> {
  const response = await apiClient.get<{ cancellations: MembershipCancellation[] }>("/memberships/cancellations");
  return response.data;
}

export async function getMembershipHistory(memberId: string): Promise<MembershipHistory> {
  const response = await apiClient.get<MembershipHistory>(`/members/${encodeURIComponent(memberId)}/membership/history`);
  return response.data;
}

export async function upgradeMembership(memberId: string, body: AssignMembershipRequest): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/membership/upgrade`, body);
  return response.data;
}

export async function downgradeMembership(memberId: string, body: AssignMembershipRequest): Promise<Member> {
  const response = await apiClient.post<Member>(`/members/${encodeURIComponent(memberId)}/membership/downgrade`, body);
  return response.data;
}

export async function extendMembership(memberId: string, days: number): Promise<MembershipExtensionResult> {
  const response = await apiClient.post<MembershipExtensionResult>(`/members/${encodeURIComponent(memberId)}/membership/extend`, { days });
  return response.data;
}

export async function requestMembershipCancellation(
  memberId: string,
  reason: string,
): Promise<MembershipCancellation> {
  const response = await apiClient.post<MembershipCancellation>(
    `/members/${encodeURIComponent(memberId)}/membership/cancellation`,
    { reason },
  );
  return response.data;
}

export async function approveMembershipCancellation(id: string): Promise<MembershipCancellation> {
  const response = await apiClient.post<MembershipCancellation>(`/membership-cancellations/${encodeURIComponent(id)}/approve`);
  return response.data;
}

export async function rejectMembershipCancellation(id: string): Promise<MembershipCancellation> {
  const response = await apiClient.post<MembershipCancellation>(`/membership-cancellations/${encodeURIComponent(id)}/reject`);
  return response.data;
}

export type { MembershipPayment };
