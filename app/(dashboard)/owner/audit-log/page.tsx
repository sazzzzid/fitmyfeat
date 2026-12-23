"use client";

import { AuditLogTable } from "@/components/admin/audit-log-table";
import { StaffGate } from "@/components/owner/staff-gate";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";

export default function OwnerAuditLogPage() {
  const { can } = usePermissions();

  return (
    <>
      <PageHeader title="Audit Log" description="Staff changes for this gym." />
      {can(PERMISSIONS.AUDIT_LOG) ? (
        <StaffGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
          <AuditLogTable scope="gym" />
        </StaffGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
