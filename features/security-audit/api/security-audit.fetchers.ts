import { apiClient } from "@/lib/api/client";
import type {
  ApiAccessEntry,
  AuditEntry,
  AuditLogin,
  AuditSession,
  DataAccessRecord,
  SecurityAlert,
  UserAuditLogin,
} from "@/features/security-audit/types/security-audit";

export async function getAuditLogs(params: { category?: string; gymId?: string }): Promise<{ entries: AuditEntry[] }> {
  const response = await apiClient.get<{ entries: AuditEntry[] }>("/audit/logs", { params });
  return response.data;
}

export async function getOrganizationActivity(gymId: string): Promise<{ entries: AuditEntry[] }> {
  const response = await apiClient.get<{ entries: AuditEntry[] }>(`/audit/organizations/${encodeURIComponent(gymId)}/activity`);
  return response.data;
}

export async function getAuditLogins(result?: string): Promise<{ logins: AuditLogin[] }> {
  const response = await apiClient.get<{ logins: AuditLogin[] }>("/audit/logins", {
    params: result ? { result } : undefined,
  });
  return response.data;
}

export async function getUserAuditLogins(userId: string): Promise<{ logins: UserAuditLogin[] }> {
  const response = await apiClient.get<{ logins: UserAuditLogin[] }>(`/audit/users/${encodeURIComponent(userId)}/logins`);
  return response.data;
}

export async function getSecurityAlerts(): Promise<{ alerts: SecurityAlert[] }> {
  const response = await apiClient.get<{ alerts: SecurityAlert[] }>("/audit/alerts");
  return response.data;
}

export async function getAuditSessions(): Promise<{ sessions: AuditSession[] }> {
  const response = await apiClient.get<{ sessions: AuditSession[] }>("/audit/sessions");
  return response.data;
}

export async function revokeAuditSession(id: string): Promise<{ revoked: true }> {
  const response = await apiClient.post<{ revoked: true }>(`/audit/sessions/${encodeURIComponent(id)}/revoke`);
  return response.data;
}

export async function getApiAccess(): Promise<{ scope: "process"; entries: ApiAccessEntry[] }> {
  const response = await apiClient.get<{ scope: "process"; entries: ApiAccessEntry[] }>("/audit/api-access");
  return response.data;
}

export async function getDataAccess(): Promise<{ records: DataAccessRecord[] }> {
  const response = await apiClient.get<{ records: DataAccessRecord[] }>("/audit/data-access");
  return response.data;
}
