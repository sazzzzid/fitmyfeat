import { apiClient } from "@/lib/api/client";
import { pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type { AuditEntry, AuditLogResponse, AuditScope } from "@/features/audit-log/types/audit-log";

/** `from` and `to` are inclusive `YYYY-MM-DD`. Omit both to read the whole scope. One page. */
export async function getAuditLog(
  scope: AuditScope,
  range?: { from: string; to: string },
  cursor?: string,
): Promise<AuditLogResponse> {
  const response = await apiClient.get<unknown>("/audit-log", {
    params: pageParams({ scope, from: range?.from, to: range?.to }, pageCursor(cursor)),
  });
  const page = parsePage<AuditEntry>(response.data, "entries");
  return { entries: page.items, nextCursor: page.nextCursor };
}
