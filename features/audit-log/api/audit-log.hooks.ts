"use client";

import { useQuery } from "@tanstack/react-query";
import { auditLogPageQuery, platformAuditLogQuery } from "@/features/audit-log/api/audit-log.queries";
import type { AuditScope } from "@/features/audit-log/types/audit-log";

export function usePlatformAuditLog(dates: { from: string; to: string }, enabled: boolean) {
  return useQuery({ ...platformAuditLogQuery(dates), enabled });
}

export function useAuditLogPage(scope: AuditScope, cursor: string) {
  return useQuery(auditLogPageQuery(scope, cursor));
}
