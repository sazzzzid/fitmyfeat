import { apiClient } from "@/lib/api/client";
import { parsePage } from "@/lib/api/pages";
import { joinListParams, joinSubmitForm, unexpectedJoinResponse } from "@/lib/gym-join";
import type { Member } from "@/types/member";
import type {
  GymJoinCode,
  GymJoinRequest,
  GymJoinRequestList,
  JoinRejectResult,
  JoinRequestStatus,
  JoinSubmitResult,
} from "@/types/gym-join";

function parseJoinCode(body: unknown): GymJoinCode {
  if (!body || typeof body !== "object") {
    throw unexpectedJoinResponse();
  }
  const record = body as Record<string, unknown>;
  if (typeof record.joinCode !== "string" || typeof record.payload !== "string") {
    throw unexpectedJoinResponse();
  }
  return { joinCode: record.joinCode, payload: record.payload };
}

export async function getJoinCode(): Promise<GymJoinCode> {
  const response = await apiClient.get<unknown>("/gyms/me/join-code");
  return parseJoinCode(response.data);
}

export async function rotateJoinCode(): Promise<GymJoinCode> {
  const response = await apiClient.post<unknown>("/gyms/me/join-code/rotate");
  return parseJoinCode(response.data);
}

/** One page. Pending omits `status`. The server already sorts newest first. */
export async function getJoinRequests(status: JoinRequestStatus, cursor?: string): Promise<GymJoinRequestList> {
  const response = await apiClient.get<unknown>("/gym-join-requests", {
    params: joinListParams(status, cursor),
  });
  const page = parsePage<GymJoinRequest>(response.data, "requests");
  return { requests: page.items, nextCursor: page.nextCursor };
}

export async function approveJoinRequest(id: string): Promise<Member> {
  const response = await apiClient.post<Member>(`/gym-join-requests/${encodeURIComponent(id)}/approve`);
  return response.data;
}

/** Omits `reason` when the owner left it empty. Never sends an empty string. */
export async function rejectJoinRequest(id: string, reason?: string): Promise<JoinRejectResult> {
  const response = await apiClient.post<JoinRejectResult>(
    `/gym-join-requests/${encodeURIComponent(id)}/reject`,
    reason === undefined ? {} : { reason },
  );
  return response.data;
}

/** Public. No bearer token and no gym id. The code selects the gym. */
export async function submitJoinRequest(input: {
  joinCode: string;
  fullName: string;
  contact: string;
  image: File;
}): Promise<JoinSubmitResult> {
  const response = await apiClient.post<JoinSubmitResult>("/gym-join-requests", joinSubmitForm(input), {
    skipAuth: true,
    withCredentials: false,
  });
  return response.data;
}
