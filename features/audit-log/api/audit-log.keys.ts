import { queryKeyRoots } from "@/lib/api/query-key-roots";
import type { AuditScope } from "@/features/audit-log/types/audit-log";

export const auditLogKeys = {
  /** Prefix of both audit lists. Invalidating this refreshes platform and gym. */
  auditLog: queryKeyRoots.auditLog,
  auditLogList: (scope: AuditScope, from = "", to = "", cursor = "") => [...queryKeyRoots.auditLog, scope, from, to, cursor] as const,
};
