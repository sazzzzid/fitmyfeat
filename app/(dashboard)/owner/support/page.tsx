"use client";

import { SupportView } from "@/components/owner/support-view";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function OwnerSupportPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();
  if (!currentUser.data) return null;
  const capabilities = memberCapabilities(currentUser.data, PERMISSIONS.MEMBER_SUPPORT);

  return (
    <>
      <PageHeader
        title="Feedback & Support"
        description="Tickets, feedback, trainer notes, and gym announcements. Nothing is emailed or sent."
      />
      {capabilities.view || capabilities.create ? (
        <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)} blocked="Member support requires an active gym.">
          <SupportView />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
