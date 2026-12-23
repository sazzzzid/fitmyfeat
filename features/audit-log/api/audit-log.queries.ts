import { queryOptions } from "@tanstack/react-query";
import { getAuditLog } from "@/features/audit-log/api/audit-log.fetchers";
import { auditLogKeys } from "@/features/audit-log/api/audit-log.keys";
import type { AuditScope } from "@/features/audit-log/types/audit-log";

export function platformAuditLogQuery(dates: { from: string; to: string }) {
  return queryOptions({
    queryKey: auditLogKeys.auditLogList("platform", dates.from, dates.to),
    queryFn: () => getAuditLog("platform", dates),
  });
}

export function auditLogPageQuery(scope: AuditScope, cursor: string) {
  return queryOptions({
    queryKey: auditLogKeys.auditLogList(scope, "", "", cursor),
    queryFn: () => getAuditLog(scope, undefined, cursor),
  });
}
