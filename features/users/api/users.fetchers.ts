import { apiClient } from "@/lib/api/client";
import { pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type {
  AssignRoleRequest,
  AssignRoleResponse,
  CreatedGymOwner,
  GymOwnerList,
  UserHistoryList,
  UserLoginList,
  UserProfile,
  UserSessionList,
  UsersResponse,
} from "@/features/users/types/user";

/** `q` matches email and is omitted when blank. One page. */
export async function getUsers(query?: string, cursor?: string): Promise<UsersResponse> {
  const q = query?.trim();
  const response = await apiClient.get<unknown>("/users", {
    params: pageParams({ q }, pageCursor(cursor)),
  });
  const page = parsePage<UsersResponse["users"][number]>(response.data, "users");
  return { users: page.items, nextCursor: page.nextCursor };
}

export async function updateUserRole(body: AssignRoleRequest): Promise<AssignRoleResponse> {
  const response = await apiClient.put<AssignRoleResponse>("/users/role", body);
  return response.data;
}

export async function listGymOwners(query?: string, cursor?: string): Promise<GymOwnerList> {
  const response = await apiClient.get<GymOwnerList>("/users/owners", {
    params: pageParams({ q: query?.trim() }, cursor),
  });
  return response.data;
}

export async function createGymOwner(email: string, password: string): Promise<CreatedGymOwner> {
  const response = await apiClient.post<CreatedGymOwner>("/users/owners", { email, password });
  return response.data;
}

export async function getUserProfile(id: string): Promise<UserProfile> {
  const response = await apiClient.get<UserProfile>(`/users/${id}`);
  return response.data;
}

export async function updateUserProfile(id: string, body: { displayName: string; contact: string }): Promise<UserProfile> {
  const response = await apiClient.patch<UserProfile>(`/users/${id}`, body);
  return response.data;
}

export async function changeUserAccess(id: string, action: "activate" | "deactivate" | "lock" | "unlock"): Promise<UserProfile> {
  const response = await apiClient.post<UserProfile>(`/users/${id}/${action}`);
  return response.data;
}

export async function verifyUser(id: string): Promise<UserProfile> {
  const response = await apiClient.post<UserProfile>(`/users/${id}/verify`);
  return response.data;
}

export async function unverifyUser(id: string): Promise<UserProfile> {
  const response = await apiClient.post<UserProfile>(`/users/${id}/unverify`);
  return response.data;
}

export async function resetUserAccess(id: string): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>(`/users/${id}/reset-access`);
  return response.data;
}

export async function getUserLogins(id: string, cursor?: string): Promise<UserLoginList> {
  const response = await apiClient.get<UserLoginList>(`/users/${id}/logins`, {
    params: pageParams({}, cursor),
  });
  return response.data;
}

export async function getUserHistory(id: string, cursor?: string): Promise<UserHistoryList> {
  const response = await apiClient.get<UserHistoryList>(`/users/${id}/history`, {
    params: pageParams({}, cursor),
  });
  return response.data;
}

export async function getUserSessions(id: string): Promise<UserSessionList> {
  const response = await apiClient.get<UserSessionList>(`/users/${id}/sessions`);
  return response.data;
}

export async function revokeUserSession(id: string, sessionId: string): Promise<{ revoked: boolean }> {
  const response = await apiClient.post<{ revoked: boolean }>(`/users/${id}/sessions/${sessionId}/revoke`);
  return response.data;
}

export async function revokeAllUserSessions(id: string): Promise<{ revoked: number }> {
  const response = await apiClient.post<{ revoked: number }>(`/users/${id}/sessions/revoke-all`);
  return response.data;
}

export async function assignUserOrganization(id: string, organizationId: string): Promise<UserProfile> {
  const response = await apiClient.post<UserProfile>(`/users/${id}/organization`, { organizationId });
  return response.data;
}
