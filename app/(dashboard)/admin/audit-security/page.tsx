"use client";

import { AuditLogTable } from "@/components/admin/audit-log-table";
import { SecurityAuditAccess } from "@/components/admin/security-audit-access";
import { SecurityAuditLog } from "@/components/admin/security-audit-log";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function SecurityAuditPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const canSecurity = user.data !== undefined && can(PERMISSIONS.VIEW_DASHBOARD);
  const canTemplates = user.data !== undefined && can(PERMISSIONS.MANAGE_ROLES);

  return (
    <>
      <PageHeader
        title="Audit & Security"
        description="Audit rows, sign-ins, sessions, access in this API process, and staff template changes. Organization history and user sessions stay on their own screens."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !canSecurity && !canTemplates ? <ForbiddenBlock /> : null}
      <div className="space-y-6">
        {canSecurity ? (
          <>
            <SecurityAuditLog />
            <SecurityAuditAccess />
          </>
        ) : null}
        {canTemplates ? (
          <section className="space-y-4">
            <h2 className="text-base font-semibold">Template changes</h2>
            <AuditLogTable scope="platform" />
          </section>
        ) : null}
      </div>
    </>
  );
}
