"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardActivityQuery, dashboardQuery } from "@/features/admin-dashboard/api/admin-dashboard.queries";

export function useDashboard() {
  return useQuery(dashboardQuery());
}

export function useDashboardActivity(from: string, to: string, enabled: boolean) {
  return useQuery({ ...dashboardActivityQuery(from, to), enabled });
}
