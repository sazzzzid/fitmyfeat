import { apiClient } from "@/lib/api/client";
import type {
  BackupRecord,
  DeploymentRecord,
  FrontendLog,
  IncidentRecord,
  MonitoringSnapshot,
  OperationsSecurity,
  RestoreRecord,
  ScheduledJob,
} from "@/features/technical-operations/types/technical-operations";

export async function getMonitoring(): Promise<MonitoringSnapshot> {
  const response = await apiClient.get<MonitoringSnapshot>("/operations/monitoring");
  return response.data;
}

export async function getOperationsLogs(): Promise<{ backend: MonitoringSnapshot["logs"]["backend"]; frontend: FrontendLog[] }> {
  const response = await apiClient.get<{ backend: MonitoringSnapshot["logs"]["backend"]; frontend: FrontendLog[] }>("/operations/logs");
  return response.data;
}

export async function createOperationsLog(body: { level: "info" | "warn" | "error"; message: string; path?: string }): Promise<void> {
  await apiClient.post("/operations/logs", body);
}

export async function getOperationsJobs(): Promise<ScheduledJob[]> {
  const response = await apiClient.get<ScheduledJob[]>("/operations/jobs");
  return response.data;
}

export async function getOperationsSecurity(): Promise<OperationsSecurity> {
  const response = await apiClient.get<OperationsSecurity>("/operations/security");
  return response.data;
}

export async function getBackups(): Promise<{ backups: BackupRecord[] }> {
  const response = await apiClient.get<{ backups: BackupRecord[] }>("/operations/backups");
  return response.data;
}

export async function createBackup(body: { label: string; status: "recorded" | "verified" | "failed"; note?: string }): Promise<BackupRecord> {
  const response = await apiClient.post<BackupRecord>("/operations/backups", body);
  return response.data;
}

export async function getRestores(): Promise<{ restores: RestoreRecord[] }> {
  const response = await apiClient.get<{ restores: RestoreRecord[] }>("/operations/restores");
  return response.data;
}

export async function createRestore(body: { backupId: string; confirmation: "RESTORE"; note?: string }): Promise<RestoreRecord> {
  const response = await apiClient.post<RestoreRecord>("/operations/restores", body);
  return response.data;
}

export async function rejectRestore(id: string): Promise<RestoreRecord> {
  const response = await apiClient.post<RestoreRecord>(`/operations/restores/${encodeURIComponent(id)}/reject`);
  return response.data;
}

export async function completeRestore(id: string): Promise<RestoreRecord> {
  const response = await apiClient.post<RestoreRecord>(`/operations/restores/${encodeURIComponent(id)}/complete`);
  return response.data;
}

export async function getDeployments(): Promise<{ deployments: DeploymentRecord[] }> {
  const response = await apiClient.get<{ deployments: DeploymentRecord[] }>("/operations/deployments");
  return response.data;
}

export async function createDeployment(body: {
  environmentLabel: "staging" | "production";
  version: string;
  note?: string;
}): Promise<DeploymentRecord> {
  const response = await apiClient.post<DeploymentRecord>("/operations/deployments", body);
  return response.data;
}

export async function getIncidents(): Promise<{ incidents: IncidentRecord[] }> {
  const response = await apiClient.get<{ incidents: IncidentRecord[] }>("/operations/incidents");
  return response.data;
}

export async function createIncident(body: {
  title: string;
  severity: "info" | "minor" | "major";
  summary: string;
}): Promise<IncidentRecord> {
  const response = await apiClient.post<IncidentRecord>("/operations/incidents", body);
  return response.data;
}

export async function resolveIncident(id: string): Promise<IncidentRecord> {
  const response = await apiClient.post<IncidentRecord>(`/operations/incidents/${encodeURIComponent(id)}/resolve`);
  return response.data;
}
