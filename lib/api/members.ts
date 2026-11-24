import { apiClient } from "@/lib/api/client";
import { collectPages, pageParams } from "@/lib/api/pages";
import type {
  AssignMembershipRequest,
  CreateMemberRequest,
  Member,
  MemberFilter,
  MembershipPayment,
  MembersResponse,
  UpdateMemberRequest,
} from "@/types/member";

/** No `status` returns current members. Left members are only included for `status=left`. `q` is omitted when blank. */
export async function getMembers(status?: MemberFilter, query?: string): Promise<MembersResponse> {
  const q = query?.trim();
  const members = await collectPages(async (cursor) => {
    const response = await apiClient.get<MembersResponse>("/members", {
      params: pageParams({ status, q }, cursor),
    });
    return { items: response.data.members, nextCursor: response.data.nextCursor };
  });
  return { members };
}

export async function createMember(body: CreateMemberRequest): Promise<Member> {
  const response = await apiClient.post<Member>("/members", body);
  return response.data;
}

export async function updateMember(id: string, body: UpdateMemberRequest): Promise<Member> {
  const response = await apiClient.patch<Member>(`/members/${encodeURIComponent(id)}`, body);
  return response.data;
}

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
