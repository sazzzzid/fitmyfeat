"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ForbiddenBlock, LoadingBlock, QueryResult } from "@/components/layout/page-states";
import { GYM_STATUS, PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { canReadGymForNav } from "@/lib/session/navigation";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";

/** Website, member app, and inventory stay closed until the gym is active. Staff never reach them. */
export function ActiveGymSetupGate({ children }: { children: React.ReactNode }) {
  const user = useCurrentUser();
  const allowed =
    user.data !== undefined && user.data.staff === undefined && user.data.permissions.includes(PERMISSIONS.GYM_WEBSITE);
  const canReadGym = user.data ? canReadGymForNav(user.data) : false;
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
    return children;
  }

  return (
    <QueryResult isLoading={gym.isLoading} isError={gym.isError} error={gym.error} onRetry={() => void gym.refetch()}>
      {gym.data?.status === GYM_STATUS.ACTIVE ? (
        children
      ) : (
        <div className="max-w-lg space-y-3 rounded-xl border border-border bg-card px-6 py-5">
          <p className="text-sm">This is available once your gym is active.</p>
          <Link href={ROUTES.ownerProfile} className="text-sm underline-offset-4 hover:underline">
            Go to my gym
          </Link>
        </div>
      )}
    </QueryResult>
  );
}
