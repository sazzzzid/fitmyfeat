"use client";

import { useQuery } from "@tanstack/react-query";
import { reportsQuery } from "@/features/reports/api/reports.queries";

export function useReports(enabled: boolean) {
  return useQuery({ ...reportsQuery(), enabled });
}
