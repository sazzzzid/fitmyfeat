"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { GYM_STATUS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { QueryResult } from "@/components/layout/page-states";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";

/** Staff routes need an active gym. The backend enforces the same rule. */
export function StaffGate({
  canReadGym,
  children,
}: {
  canReadGym: boolean;
  children: React.ReactNode;
}) {
  const gym = useQuery({ queryKey: queryKeys.gym, queryFn: getMyGym, enabled: canReadGym });

  if (!canReadGym) {
    return children;
  }

  return (
    <QueryResult
      isLoading={gym.isLoading}
      isError={gym.isError}
      error={gym.error}
      onRetry={() => void gym.refetch()}
    >
      {gym.data?.status === GYM_STATUS.ACTIVE ? children : <StaffGymBlocked />}
    </QueryResult>
  );
}

function StaffGymBlocked() {
  return (
    <div className="max-w-lg space-y-3 rounded-xl border border-border bg-card px-6 py-5">
      <p className="text-sm">Staff management is available after your gym is approved.</p>
      <Link href={ROUTES.ownerProfile} className="text-sm underline-offset-4 hover:underline">
        Go to my gym
      </Link>
    </div>
  );
}
