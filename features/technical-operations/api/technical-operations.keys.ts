import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const technicalOperationsKeys = {
  technicalMonitoring: [...queryKeyRoots.operations, "monitoring"] as const,
  technicalLogs: [...queryKeyRoots.operations, "logs"] as const,
  technicalJobs: [...queryKeyRoots.operations, "jobs"] as const,
  technicalSecurity: [...queryKeyRoots.operations, "security"] as const,
  technicalBackups: [...queryKeyRoots.operations, "backups"] as const,
  technicalRestores: [...queryKeyRoots.operations, "restores"] as const,
  technicalDeployments: [...queryKeyRoots.operations, "deployments"] as const,
  technicalIncidents: [...queryKeyRoots.operations, "incidents"] as const,
};
