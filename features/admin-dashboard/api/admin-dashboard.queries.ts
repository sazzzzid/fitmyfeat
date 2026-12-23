import { queryOptions } from "@tanstack/react-query";
import { getDashboard, getDashboardActivity } from "@/features/admin-dashboard/api/admin-dashboard.fetchers";
import { adminDashboardKeys } from "@/features/admin-dashboard/api/admin-dashboard.keys";

export function dashboardQuery() {
  return queryOptions({
    queryKey: adminDashboardKeys.dashboard,
    queryFn: getDashboard,
  });
}

export function dashboardActivityQuery(from: string, to: string) {
  return queryOptions({
    queryKey: adminDashboardKeys.dashboardActivity(from, to),
    queryFn: () => getDashboardActivity(from, to),
  });
}
