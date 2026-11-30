"use client";

import { useQuery } from "@tanstack/react-query";
import { auditDetailText } from "@/components/admin/platform-role-form";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { getErrorMessage } from "@/lib/api/client";
import { getPlatformRoleAudit } from "@/lib/api/platform-roles";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { PlatformRoleAuditEntry } from "@/types/platform-role";

const ACTION_LABELS: Record<PlatformRoleAuditEntry["action"], string> = {
  role_created: "Role created",
  role_updated: "Role updated",
  role_permission_changed: "Permission changed",
  role_group_applied: "Group applied",
  role_deleted: "Role deleted",
  permission_group_updated: "Permission group updated",
};

export function PlatformRoleAudit() {
  const audit = useQuery({ queryKey: queryKeys.platformRoleAudit, queryFn: getPlatformRoleAudit });

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Audit</h2>
      {audit.isPending ? <LoadingBlock /> : null}
      {audit.isError ? <ErrorBlock message={getErrorMessage(audit.error)} onRetry={() => void audit.refetch()} /> : null}
      {audit.data && audit.data.entries.length === 0 ? <EmptyBlock title="No audit entries." /> : null}
      {audit.data && audit.data.entries.length > 0 ? (
        <ul className="text-sm">
          {audit.data.entries.map((entry) => {
            const detail = auditDetailText(entry.detail);
            return (
              <li key={entry.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                <p className="font-medium">{ACTION_LABELS[entry.action]}</p>
                <p className="text-muted-foreground">
                  {entry.actorEmail} · {formatDateTime(entry.createdAt)}
                </p>
                {detail ? <p className="mt-1">{detail}</p> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
