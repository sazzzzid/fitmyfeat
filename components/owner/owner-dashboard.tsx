"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { EmptyBlock, ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { DashboardSections } from "@/components/owner/dashboard-sections";
import { firstName, greeting } from "@/components/owner/dashboard-summary";
import { LogoTile } from "@/components/layout/gym-logo-tile";
import { buttonVariants } from "@/components/ui/button";
import { GYM_STATUS, PERMISSIONS, ROLES, type GymStatus } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";
import { getOwnerProfile } from "@/lib/api/owner-profile";
import { cn } from "@/lib/utils";

const NOT_ACTIVE_COPY: Record<Exclude<GymStatus, "active">, string> = {
  setup_in_progress: "Finish your gym setup and submit it for approval.",
  pending: "Your gym is waiting for Super Admin approval.",
};

function GymProfileLink({ label }: { label: string }) {
  return (
    <Link href={ROUTES.ownerProfile} className={cn(buttonVariants(), "h-9")}>
      {label}
    </Link>
  );
}

export function OwnerDashboard() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const isStaff = user.data?.staff !== undefined;
  const isGymOwner = user.data?.role === ROLES.GYM_OWNER;
  const canReadGym = !isStaff && can(PERMISSIONS.MANAGE_GYM_SETUP);
  const gym = useQuery({ queryKey: queryKeys.gym, queryFn: getMyGym, enabled: canReadGym });
  const profile = useQuery({
    queryKey: queryKeys.ownerProfile,
    queryFn: getOwnerProfile,
    enabled: !isStaff && can(PERMISSIONS.MANAGE_OWNER_PROFILE),
  });

  if (isStaff || !(isGymOwner || can(PERMISSIONS.MANAGE_GYM_SETUP) || can(PERMISSIONS.CREATE_GYM))) {
    return <ForbiddenBlock />;
  }

  if (!canReadGym) {
    return (
      <EmptyBlock
        title="No gym yet."
        description="Create your gym to get started."
        action={<GymProfileLink label="Create gym" />}
      />
    );
  }

  return (
    <QueryResult
      isLoading={gym.isLoading}
      isError={gym.isError}
      error={gym.error}
      onRetry={() => void gym.refetch()}
    >
      {gym.data === null ? (
        <EmptyBlock
          title="No gym yet."
          description="Create your gym to get started."
          action={<GymProfileLink label="Create gym" />}
        />
      ) : gym.data && gym.data.status !== GYM_STATUS.ACTIVE ? (
        <EmptyBlock
          title="Your dashboard opens once your gym is active."
          description={NOT_ACTIVE_COPY[gym.data.status]}
          action={<GymProfileLink label="Go to gym profile" />}
        />
      ) : gym.data ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <LogoTile name={gym.data.gymName} logoValue={gym.data.logoValue} className="size-8 text-xs" />
            {firstName(profile.data?.displayName) ? (
              <span>
                {greeting(new Date())}, {firstName(profile.data?.displayName)}
              </span>
            ) : null}
            <span className="text-foreground">{gym.data.gymName ?? "Your gym"}</span>
            <StatusText label="Active" tone="success" />
          </div>
          <DashboardSections
            canViewMembers={user.data ? memberCapabilities(user.data).view : false}
            canViewFinance={can(PERMISSIONS.MANAGE_GYM_FINANCE)}
          />
        </div>
      ) : null}
    </QueryResult>
  );
}
