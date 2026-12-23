import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const securityAuditKeys = {
  securityAuditLogs: (category: string, gymId: string) => [...queryKeyRoots.securityAudit, "logs", category, gymId] as const,
  securityAuditActivity: (gymId: string) => [...queryKeyRoots.securityAudit, "activity", gymId] as const,
  securityLogins: (result: string) => [...queryKeyRoots.securityAudit, "logins", result] as const,
  securityUserLogins: (userId: string) => [...queryKeyRoots.securityAudit, "users", userId, "logins"] as const,
  securityAlerts: [...queryKeyRoots.securityAudit, "alerts"] as const,
  securitySessions: [...queryKeyRoots.securityAudit, "sessions"] as const,
  securityApiAccess: [...queryKeyRoots.securityAudit, "api-access"] as const,
  securityDataAccess: [...queryKeyRoots.securityAudit, "data-access"] as const,
};
