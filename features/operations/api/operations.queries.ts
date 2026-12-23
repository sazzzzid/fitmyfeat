import { queryOptions } from "@tanstack/react-query";
import { getDashboardOperations } from "@/features/operations/api/operations.fetchers";
import { operationsKeys } from "@/features/operations/api/operations.keys";

export function dashboardOperationsQuery() {
  return queryOptions({
    queryKey: operationsKeys.dashboardOperations,
    queryFn: getDashboardOperations,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
