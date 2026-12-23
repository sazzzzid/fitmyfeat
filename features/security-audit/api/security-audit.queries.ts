import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { getApiAccess, getAuditLogins, getAuditLogs, getAuditSessions, getDataAccess, getOrganizationActivity, getSecurityAlerts, getUserAuditLogins } from "@/features/security-audit/api/security-audit.fetchers";
import { securityAuditKeys } from "@/features/security-audit/api/security-audit.keys";

export function securityLoginsQuery(result: "" | "invalid_credentials") {
  return queryOptions({
    queryKey: securityAuditKeys.securityLogins(result),
    queryFn: () => getAuditLogins(result || undefined),
  });
}

export function securityUserLoginsQuery(opened: string | null, queryClient: QueryClient) {
  return queryOptions({
    queryKey: securityAuditKeys.securityUserLogins(opened ?? ""),
    queryFn: async () => {
      const result = await getUserAuditLogins(opened ?? "");
      await queryClient.invalidateQueries({ queryKey: securityAuditKeys.securityDataAccess });
      return result;
    },
  });
}

export function securityAlertsQuery() {
  return queryOptions({
    queryKey: securityAuditKeys.securityAlerts,
    queryFn: getSecurityAlerts,
  });
}

export function securitySessionsQuery() {
  return queryOptions({
    queryKey: securityAuditKeys.securitySessions,
    queryFn: getAuditSessions,
  });
}

export function securityApiAccessQuery() {
  return queryOptions({
    queryKey: securityAuditKeys.securityApiAccess,
    queryFn: getApiAccess,
  });
}

export function securityDataAccessQuery() {
  return queryOptions({
    queryKey: securityAuditKeys.securityDataAccess,
    queryFn: getDataAccess,
  });
}

export function securityAuditLogsQuery(category: string, gymId: string, query: { category?: string; gymId?: string } | { error: string }) {
  return queryOptions({
    queryKey: securityAuditKeys.securityAuditLogs(category, gymId),
    queryFn: () => getAuditLogs("error" in query ? {} : query),
  });
}

export function securityOrganizationActivityQuery(opened: string | null, queryClient: QueryClient) {
  return queryOptions({
    queryKey: securityAuditKeys.securityAuditActivity(opened ?? ""),
    queryFn: async () => {
      const result = await getOrganizationActivity(opened ?? "");
      await queryClient.invalidateQueries({ queryKey: securityAuditKeys.securityDataAccess });
      return result;
    },
  });
}
