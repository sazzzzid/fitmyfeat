import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const adminDashboardKeys = {
  dashboard: queryKeyRoots.dashboard,
  dashboardActivity: (from: string, to: string) => [...queryKeyRoots.dashboard, "activity", from, to] as const,
};
