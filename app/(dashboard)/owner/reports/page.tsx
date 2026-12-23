"use client";

import { ReportsView } from "@/components/owner/reports-view";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function OwnerReportsPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();

  if (!currentUser.data) return null;

  const capabilities = memberCapabilities(currentUser.data, PERMISSIONS.REPORTS);

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description="One current snapshot. It has no date range and no payment amount."
      />
      {capabilities.view ? (
        <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)} blocked="Reports require an active gym.">
          <ReportsView />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
