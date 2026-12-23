import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const operationsKeys = {
  dashboardOperations: [...queryKeyRoots.dashboard, "operations"] as const,
};
