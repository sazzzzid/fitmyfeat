import { apiClient } from "@/lib/api/client";
import { collectPages, pageParams } from "@/lib/api/pages";
import type { AuditLogResponse, AuditScope } from "@/types/audit-log";

/** `from` and `to` are inclusive `YYYY-MM-DD`. Omit both to read the whole scope. */
export async function getAuditLog(scope: AuditScope, range?: { from: string; to: string }): Promise<AuditLogResponse> {
  const entries = await collectPages(async (cursor) => {
    const response = await apiClient.get<AuditLogResponse>("/audit-log", {
      params: pageParams({ scope, from: range?.from, to: range?.to }, cursor),
    });
    return { items: response.data.entries, nextCursor: response.data.nextCursor };
  });
  return { entries };
}
