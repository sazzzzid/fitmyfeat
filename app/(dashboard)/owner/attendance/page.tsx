"use client";

import { AttendanceView } from "@/components/owner/attendance-view";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function OwnerAttendancePage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data, PERMISSIONS.ATTENDANCE);

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Check members in and out. Members do not sign in from this screen."
      />
      {capabilities.view || capabilities.create || capabilities.manage ? (
        <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
          <AttendanceView />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
