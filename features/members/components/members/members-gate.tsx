"use client";

import { GYM_STATUS } from "@/constants/permissions";
import { MemberGymBlocked } from "@/features/members/components/members/member-gym-blocked";
import { QueryResult } from "@/components/layout/page-states";
import { useMyGym } from "@/features/gym-setup";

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
  const gym = useMyGym(canReadGym);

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
