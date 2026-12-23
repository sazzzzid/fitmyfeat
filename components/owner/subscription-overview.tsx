"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { EmptyBlock, ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { CurrentPlanCard } from "@/components/owner/current-plan-card";
import { PlanList } from "@/components/owner/plan-list";
import { buttonVariants } from "@/components/ui/button";
import { GYM_STATUS, PERMISSIONS, ROLES } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getMyGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";
import { getMySubscription } from "@/lib/api/subscriptions";
import { cn } from "@/lib/utils";

function CreateGymEmpty() {
  return (
    <EmptyBlock
      title="Create your gym first."
      description="Plans are available once your gym is set up and approved."
      action={
        <Link href={ROUTES.ownerProfile} className={cn(buttonVariants(), "h-9")}>
          Go to my gym
        </Link>
      }
    />
  );
}

function ActiveGymSubscription() {
  const subscription = useQuery({ queryKey: queryKeys.subscriptionsMe, queryFn: getMySubscription });

  return (
    <div className="space-y-8">
      <QueryResult
        isLoading={subscription.isLoading}
        isError={subscription.isError}
        error={subscription.error}
        onRetry={() => void subscription.refetch()}
      >
        {subscription.data ? <CurrentPlanCard subscription={subscription.data} /> : null}
      </QueryResult>
      <PlanList subscription={subscription.data ?? null} />
    </div>
  );
}

function SubscriptionWithoutGym() {
  const subscription = useQuery({ queryKey: queryKeys.subscriptionsMe, queryFn: getMySubscription });

  return (
    <QueryResult
      isLoading={subscription.isLoading}
      isError={subscription.isError}
      error={subscription.error}
      onRetry={() => void subscription.refetch()}
    >
      {subscription.data === null ? (
        <CreateGymEmpty />
      ) : subscription.data ? (
        <div className="space-y-8">
          <CurrentPlanCard subscription={subscription.data} />
          <PlanList subscription={subscription.data} />
        </div>
      ) : null}
    </QueryResult>
  );
}

export function SubscriptionOverview() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = can(PERMISSIONS.MANAGE_GYM_SUBSCRIPTION) || user.data?.role === ROLES.GYM_OWNER;
  const canReadGym = can(PERMISSIONS.MANAGE_GYM_SETUP);
  const gym = useQuery({
    queryKey: queryKeys.gym,
    queryFn: getMyGym,
    enabled: allowed && canReadGym,
  });

  if (!allowed) {
    return <ForbiddenBlock />;
  }

  if (!canReadGym) {
    return <SubscriptionWithoutGym />;
  }

  return (
    <QueryResult
      isLoading={gym.isLoading}
      isError={gym.isError}
      error={gym.error}
      onRetry={() => void gym.refetch()}
    >
      {gym.data === null ? (
        <CreateGymEmpty />
      ) : gym.data && gym.data.status !== GYM_STATUS.ACTIVE ? (
        <EmptyBlock
          title="Plans become available after your gym is approved."
          description="You can choose a plan once a Super Admin activates your gym."
        />
      ) : gym.data ? (
        <ActiveGymSubscription />
      ) : null}
    </QueryResult>
  );
}
