"use client";

import { memberCapabilities } from "@/lib/session/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { MembershipManagement } from "@/components/owner/membership-management";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function OwnerMembershipsPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data, PERMISSIONS.MEMBERSHIP_MANAGEMENT);

  return (
    <>
      <PageHeader
        title="Membership Management"
        description="One membership per member. Renew, extend, change plan, or decide a cancellation."
      />
      {capabilities.view || capabilities.create || capabilities.manage ? (
        <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
          <MembershipManagement />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
