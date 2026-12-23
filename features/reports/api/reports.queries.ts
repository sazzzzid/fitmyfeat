import { queryOptions } from "@tanstack/react-query";
import { getReports } from "@/features/reports/api/reports.fetchers";
import { reportKeys } from "@/features/reports/api/reports.keys";

export function reportsQuery() {
  return queryOptions({
    queryKey: reportKeys.reports,
    queryFn: getReports,
  });
}
