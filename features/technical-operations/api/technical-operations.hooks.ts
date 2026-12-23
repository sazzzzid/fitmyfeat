"use client";

import { useQuery } from "@tanstack/react-query";
import { backupsQuery, deploymentsQuery, incidentsQuery, monitoringQuery, restoresQuery, technicalJobsQuery, technicalLogsQuery, technicalSecurityQuery } from "@/features/technical-operations/api/technical-operations.queries";

export function useMonitoring() {
  return useQuery(monitoringQuery());
}

export function useTechnicalLogs() {
  return useQuery(technicalLogsQuery());
}

export function useTechnicalJobs() {
  return useQuery(technicalJobsQuery());
}

export function useTechnicalSecurity() {
  return useQuery(technicalSecurityQuery());
}

export function useBackups(enabled = true) {
  return useQuery({ ...backupsQuery(), enabled });
}

export function useRestores() {
  return useQuery(restoresQuery());
}

export function useDeployments() {
  return useQuery(deploymentsQuery());
}

export function useIncidents() {
  return useQuery(incidentsQuery());
}
