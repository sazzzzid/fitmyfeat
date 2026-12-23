"use client";

import { TechnicalMonitoring } from "@/components/admin/technical-monitoring";
import { TechnicalRecords } from "@/components/admin/technical-records";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function TechnicalOperationsPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.VIEW_DASHBOARD);

  return (
    <>
      <PageHeader
        title="Technical operations"
        description="Health of this API process and stored operational records. Nothing here restarts the server, flushes a cache, or replaces the database."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="space-y-6">
          <TechnicalMonitoring />
          <TechnicalRecords />
        </div>
      ) : null}
    </>
  );
}
