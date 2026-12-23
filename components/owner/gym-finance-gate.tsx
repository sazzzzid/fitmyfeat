"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ForbiddenBlock, LoadingBlock, QueryResult } from "@/components/layout/page-states";
import { GYM_STATUS, PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";

/** Gym finance routes run only for an active gym. Staff never reach them. */
export function GymFinanceGate({ children }: { children: React.ReactNode }) {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = can(PERMISSIONS.MANAGE_GYM_FINANCE) && user.data?.staff === undefined;
  const canReadGym = can(PERMISSIONS.MANAGE_GYM_SETUP);
  const gym = useQuery({
    queryKey: queryKeys.gym,
    queryFn: getMyGym,
    enabled: allowed && canReadGym,
  });

  if (user.isLoading) {
    return <LoadingBlock />;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }
  if (!canReadGym) {
    return <FinanceGymBlocked showGymLink={false} />;
  }

  return (
    <QueryResult
      isLoading={gym.isLoading}
      isError={gym.isError}
      error={gym.error}
      onRetry={() => void gym.refetch()}
    >
      {gym.data?.status === GYM_STATUS.ACTIVE ? children : <FinanceGymBlocked showGymLink />}
    </QueryResult>
  );
}

function FinanceGymBlocked({ showGymLink }: { showGymLink: boolean }) {
  return (
    <div className="max-w-lg space-y-3 rounded-xl border border-border bg-card px-6 py-5">
      <p className="text-sm">Gym finance is available once your gym is active.</p>
      {showGymLink ? (
        <Link href={ROUTES.ownerProfile} className="text-sm underline-offset-4 hover:underline">
          Go to my gym
        </Link>
      ) : null}
    </div>
  );
}
