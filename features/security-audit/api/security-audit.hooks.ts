"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { securityAlertsQuery, securityApiAccessQuery, securityAuditLogsQuery, securityDataAccessQuery, securityLoginsQuery, securityOrganizationActivityQuery, securitySessionsQuery, securityUserLoginsQuery } from "@/features/security-audit/api/security-audit.queries";

export function useSecurityLogins(result: "" | "invalid_credentials") {
  return useQuery(securityLoginsQuery(result));
}

/** Opening the list records a data-access view, so the query refreshes the data-access list after it loads. */
export function useSecurityUserLogins(opened: string | null, enabled: boolean) {
  const queryClient = useQueryClient();
  return useQuery({ ...securityUserLoginsQuery(opened, queryClient), enabled });
}

export function useSecurityAlerts() {
  return useQuery(securityAlertsQuery());
}

export function useSecuritySessions() {
  return useQuery(securitySessionsQuery());
}

export function useSecurityApiAccess() {
  return useQuery(securityApiAccessQuery());
}

export function useSecurityDataAccess() {
  return useQuery(securityDataAccessQuery());
}

export function useSecurityAuditLogs(category: string, gymId: string, query: { category?: string; gymId?: string } | { error: string }, enabled: boolean) {
  return useQuery({ ...securityAuditLogsQuery(category, gymId, query), enabled });
}

/** Opening the list records a data-access view, so the query refreshes the data-access list after it loads. */
export function useSecurityOrganizationActivity(opened: string | null, enabled: boolean) {
  const queryClient = useQueryClient();
  return useQuery({ ...securityOrganizationActivityQuery(opened, queryClient), enabled });
}
