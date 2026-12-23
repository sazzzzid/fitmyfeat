"use client";

import { SupportKnowledge } from "@/components/admin/support-knowledge";
import { SupportOrganization } from "@/components/admin/support-organization";
import { SupportPublishing } from "@/components/admin/support-publishing";
import { SupportTickets } from "@/components/admin/support-tickets";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function SupportPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);

  return (
    <>
      <PageHeader
        title="Support & customer success"
        description="Tickets, onboarding, announcements, and feedback for gyms. Saving a notification does not send a message."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="space-y-6">
          <SupportTickets />
          <SupportOrganization />
          <SupportPublishing />
          <SupportKnowledge />
        </div>
      ) : null}
    </>
  );
}
