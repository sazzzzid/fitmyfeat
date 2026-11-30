"use client";

import { SecurityAuditAccess } from "@/components/admin/security-audit-access";
import { SecurityAuditLog } from "@/components/admin/security-audit-log";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";

export default function SecurityAuditPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.VIEW_DASHBOARD);

  return (
    <>
      <PageHeader
        title="Audit & security"
        description="Audit rows, sign-ins, sessions, and access in this API process. Organization history and user sessions stay on their own screens."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="space-y-6">
          <SecurityAuditLog />
          <SecurityAuditAccess />
        </div>
      ) : null}
    </>
  );
}
