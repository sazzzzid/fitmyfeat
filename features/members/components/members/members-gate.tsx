"use client";

import { useQuery } from "@tanstack/react-query";
import { GYM_STATUS } from "@/constants/permissions";
import { MemberGymBlocked } from "@/features/members/components/members/member-gym-blocked";
import { QueryResult } from "@/components/layout/page-states";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";

/** Both member pages need an active gym. The backend enforces the same rule. */
export function MembersGate({
  canReadGym,
  blocked = "Member management is available after your gym is approved.",
  children,
}: {
  canReadGym: boolean;
  blocked?: string;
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
      {gym.data?.status === GYM_STATUS.ACTIVE ? children : <MemberGymBlocked message={blocked} />}
    </QueryResult>
  );
}
