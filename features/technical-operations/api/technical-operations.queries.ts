import { queryOptions } from "@tanstack/react-query";
import { getBackups, getDeployments, getIncidents, getMonitoring, getOperationsJobs, getOperationsLogs, getOperationsSecurity, getRestores } from "@/features/technical-operations/api/technical-operations.fetchers";
import { technicalOperationsKeys } from "@/features/technical-operations/api/technical-operations.keys";
import { REFRESH_MS } from "@/features/technical-operations/constants";

export function monitoringQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalMonitoring,
    queryFn: getMonitoring,
    refetchInterval: REFRESH_MS,
  });
}

export function technicalLogsQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalLogs,
    queryFn: getOperationsLogs,
  });
}

export function technicalJobsQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalJobs,
    queryFn: getOperationsJobs,
  });
}

export function technicalSecurityQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalSecurity,
    queryFn: getOperationsSecurity,
  });
}

export function backupsQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalBackups,
    queryFn: getBackups,
  });
}

export function restoresQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalRestores,
    queryFn: getRestores,
  });
}

export function deploymentsQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalDeployments,
    queryFn: getDeployments,
  });
}

export function incidentsQuery() {
  return queryOptions({
    queryKey: technicalOperationsKeys.technicalIncidents,
    queryFn: getIncidents,
  });
}
