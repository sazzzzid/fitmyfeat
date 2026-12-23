import { queryOptions } from "@tanstack/react-query";
import { getGymOverview } from "@/features/owner-dashboard/api/gym-overview.fetchers";
import { ownerDashboardKeys } from "@/features/owner-dashboard/api/owner-dashboard.keys";

export function gymOverviewQuery() {
  return queryOptions({
    queryKey: ownerDashboardKeys.gymOverview,
    queryFn: getGymOverview,
    staleTime: 0,
    refetchOnMount: "always",
  });
}
