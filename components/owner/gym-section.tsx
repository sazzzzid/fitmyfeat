"use client";

import { useQuery } from "@tanstack/react-query";
import { QueryResult } from "@/components/layout/page-states";
import { GymCreateForm } from "@/components/owner/gym-create-form";
import { GymDetails } from "@/components/owner/gym-details";
import { ProfileCard } from "@/components/owner/profile-card";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";

export function GymSection() {
  const { can } = usePermissions();
  const gym = useQuery({ queryKey: queryKeys.gym, queryFn: getMyGym });

  return (
    <ProfileCard title="Gym information" description="Manage the information associated with your gym.">
      <QueryResult
        isLoading={gym.isLoading}
        isError={gym.isError}
        error={gym.error}
        onRetry={() => void gym.refetch()}
      >
        {gym.data ? (
          <GymDetails gym={gym.data} />
        ) : can(PERMISSIONS.CREATE_GYM) ? (
          <GymCreateForm />
        ) : (
          <div className="space-y-1">
            <p className="font-medium">No gym created yet</p>
            <p className="text-sm text-muted-foreground">Your account can&apos;t create a gym.</p>
          </div>
        )}
      </QueryResult>
    </ProfileCard>
  );
}
