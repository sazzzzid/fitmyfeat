"use client";

import { ForbiddenBlock, EmptyBlock } from "@/components/layout/page-states";
import { GymSection } from "@/features/gym-setup/components/gym-section";
import { OwnerProfileForm } from "@/features/gym-setup/components/owner-profile-form";
import { ProfileCard } from "@/features/gym-setup/components/profile-card";
import { PERMISSIONS, ROLES } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

/** Account, then gym, in one limited-width column. Each card shows only with its own permission. */
export function OwnerProfileView() {
  const user = useCurrentUser();
  const { can, canAny } = usePermissions();
  const showAccount = can(PERMISSIONS.MANAGE_OWNER_PROFILE);
  const showGym = canAny([PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM]);
  const isGymOwner = user.data?.role === ROLES.GYM_OWNER;

  if (!showAccount && !showGym) {
    if (isGymOwner) {
      return <EmptyBlock title="Nothing to edit on this profile." />;
    }
    return <ForbiddenBlock />;
  }

  return (
    <div className="max-w-[1000px] space-y-6">
      {showAccount ? (
        <ProfileCard title="Account" description="Your personal account information.">
          <OwnerProfileForm />
        </ProfileCard>
      ) : null}
      {showGym ? <GymSection /> : null}
    </div>
  );
}
