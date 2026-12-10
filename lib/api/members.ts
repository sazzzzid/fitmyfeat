import { memberExportCsv } from "@/components/owner/member-contact";
import { apiClient } from "@/lib/api/client";
import { collectPages, pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type {
  AccountStatus,
  AssignMembershipRequest,
  Member,
  MemberDocument,
  MemberFilter,
  MemberHistoryEvent,
  MemberImportRow,
  MemberNoteEntry,
  MemberProfile,
  MemberSummary,
  MembershipPayment,
  MembersResponse,
  UpdateMemberRequest,
} from "@/types/member";

export interface MemberListFilters {
  accountStatus?: AccountStatus;
  tag?: string;
}

/** No `status` returns current members. Left members are only included for `status=left`. Blank filters are omitted. One page. */
export async function getMembers(
  status?: MemberFilter,
  query?: string,
  filters: MemberListFilters = {},
  cursor?: string,
): Promise<MembersResponse> {
  const q = query?.trim();
  const tag = filters.tag?.trim();
  const response = await apiClient.get<unknown>("/members", {
    params: pageParams({ status, q, accountStatus: filters.accountStatus, tag }, pageCursor(cursor)),
  });
  const page = parsePage<Member>(response.data, "members");
  return { members: page.items, nextCursor: page.nextCursor };
}

/** Every matching member. Dashboard counts and member pickers use this. Tables use `getMembers`. */
export async function collectMemberPages(
  status?: MemberFilter,
  query?: string,
  filters: MemberListFilters = {},
): Promise<MembersResponse> {
  const members = await collectPages(async (cursor) => {
    const page = await getMembers(status, query, filters, cursor);
    return { items: page.members, nextCursor: page.nextCursor };
  });
  return { members };
}

export async function getMemberSummary(): Promise<MemberSummary> {
  const response = await apiClient.get<MemberSummary>("/members/summary");
  return response.data;
}

export async function getMemberProfile(id: string): Promise<MemberProfile> {
  const response = await apiClient.get<MemberProfile>(`/members/${encodeURIComponent(id)}`);
  return response.data;
}

export async function setMemberAccountStatus(id: string, status: AccountStatus): Promise<MemberProfile> {
  const response = await apiClient.post<MemberProfile>(`/members/${encodeURIComponent(id)}/${status === "active" ? "activate" : status === "inactive" ? "deactivate" : "suspend"}`);
  return response.data;
}

export async function addMemberNote(id: string, body: string): Promise<MemberNoteEntry> {
  const response = await apiClient.post<MemberNoteEntry>(`/members/${encodeURIComponent(id)}/notes`, { body });
  return response.data;
}

export async function uploadMemberDocument(id: string, file: File): Promise<MemberDocument> {
  const body = new FormData();
  body.append("document", file);
  const response = await apiClient.post<MemberDocument>(`/members/${encodeURIComponent(id)}/documents`, body);
  return response.data;
}

export async function downloadMemberDocument(memberId: string, documentId: string, fileName: string): Promise<void> {
  const response = await apiClient.get<Blob>(
    `/members/${encodeURIComponent(memberId)}/documents/${encodeURIComponent(documentId)}`,
    { responseType: "blob" },
  );
  saveBlob(response.data, fileName);
}

export async function deleteMemberDocument(memberId: string, documentId: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(
    `/members/${encodeURIComponent(memberId)}/documents/${encodeURIComponent(documentId)}`,
  );
  return response.data;
}

export async function getMemberHistory(id: string): Promise<{ events: MemberHistoryEvent[] }> {
  const response = await apiClient.get<{ events: MemberHistoryEvent[] }>(`/members/${encodeURIComponent(id)}/history`);
  return response.data;
}

export async function importMembers(body: {
  members: MemberImportRow[];
  allowDuplicateContact?: boolean;
}): Promise<{ imported: number }> {
  const response = await apiClient.post<{ imported: number }>("/members/import", body);
  return response.data;
}

export async function exportMembers(accountStatus?: AccountStatus): Promise<void> {
  const response = await apiClient.get<Blob>("/members/export", {
    params: accountStatus ? { accountStatus } : undefined,
    responseType: "blob",
  });
  const csv = memberExportCsv(await response.data.text());
  saveBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "members.csv");
}

export async function transferMember(id: string, branchId: string): Promise<MemberProfile> {
  const response = await apiClient.post<MemberProfile>(`/members/${encodeURIComponent(id)}/transfer`, { branchId });
  return response.data;
}

function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * Multipart. The image field is the File from the input. `false` removes Content-Type so the
 * browser sets the multipart boundary. Do not send this create as JSON.
 */
const multipart = { headers: { "Content-Type": false } } as const;

export async function createMember(body: FormData): Promise<Member> {
  const response = await apiClient.post<Member>("/members", body, multipart);
  return response.data;
}

/** JSON when no new photo is chosen. Multipart when `body` is form data that includes `image`. */
export async function updateMember(id: string, body: UpdateMemberRequest | FormData): Promise<Member> {
  const response = await apiClient.patch<Member>(
    `/members/${encodeURIComponent(id)}`,
    body,
    body instanceof FormData ? multipart : undefined,
  );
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
