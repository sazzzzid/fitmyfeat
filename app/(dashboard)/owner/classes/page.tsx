"use client";

import { ClassesView } from "@/components/owner/classes-view";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";

export default function OwnerClassesPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data);

  return (
    <>
      <PageHeader
        title="Classes"
        description="Weekly classes, the day’s sessions, and bookings made by the gym."
      />
      {capabilities.view || capabilities.create ? (
        <MembersGate
          canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}
          blocked="Class management is available after your gym is approved."
        >
          <ClassesView />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
