"use client";

import { LeadsView } from "@/components/owner/leads-view";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function OwnerLeadsPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data, PERMISSIONS.LEADS);

  return (
    <>
      <PageHeader
        title="Leads & CRM"
        description="Enquiries, follow-ups, trials, and conversion. A converted lead is not a new member."
      />
      {capabilities.view || capabilities.create ? (
        <MembersGate
          canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}
          blocked="Lead management is available after your gym is approved."
        >
          <LeadsView />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
