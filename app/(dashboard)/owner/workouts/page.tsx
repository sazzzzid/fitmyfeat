"use client";

import { MembersGate } from "@/components/owner/members-gate";
import { WorkoutView } from "@/components/owner/workout-view";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";

export default function OwnerWorkoutsPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data);

  return (
    <>
      <PageHeader
        title="Workout & Diet"
        description="Exercises, templates, and the current plan, progress, and feedback for a member."
      />
      {capabilities.view || capabilities.manage ? (
        <MembersGate
          canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}
          blocked="Workout management is available after your gym is approved."
        >
          <WorkoutView />
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
    </>
  );
}
