"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardOperationsQuery } from "@/features/operations/api/operations.queries";

export function useDashboardOperations(enabled: boolean) {
  return useQuery({ ...dashboardOperationsQuery(), enabled });
}
