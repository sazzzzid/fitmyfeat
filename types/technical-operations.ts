export interface ProcessUsage {
  scope: "process";
  startedAt: string;
  totalRequests: number;
  successCount: number;
  clientErrorCount: number;
  serverErrorCount: number;
}

export interface BackendException {
  occurredAt: string;
  statusCode: number;
  method: string;
  path: string;
}

export interface FrontendLog {
  id: string;
  level: "info" | "warn" | "error";
  message: string;
  path: string | null;
  createdAt: string;
  actorEmail: string;
}

export interface JobRun {
  status: "succeeded" | "failed";
  startedAt: string;
  finishedAt: string;
}

export interface ScheduledJob {
  code: string;
  schedule: string;
  timeZone: string;
  lastRun: JobRun | null;
}

export interface SecurityEvent {
  createdAt: string;
  result: "invalid_credentials" | "disabled" | "locked";
  email: string;
}

export interface OperationsSecurity {
  windowHours: 24;
  invalidCredentialCount: number;
  disabledCount: number;
  lockedCount: number;
  recent: SecurityEvent[];
}

export interface MonitoringSnapshot {
  api: {
    status: "up";
    scope: "process";
    uptimeSeconds: number;
    usage: ProcessUsage;
  };
  server: {
    scope: "process";
    sampledAt: string;
    cpuCount: number;
    loadAverage: [number, number, number];
    memory: { totalBytes: number; freeBytes: number; processRssBytes: number; heapUsedBytes: number };
    uptimeSeconds: number;
  };
  database: { status: "up" | "down"; latencyMs: number | null; connections: number | null };
  redis: { status: "not_configured" | "not_checked"; configured: boolean };
  logs: { backend: BackendException[]; frontend: FrontendLog[] };
  errors: { recent: BackendException[] };
  jobs: ScheduledJob[];
  queue: { driver: "none"; status: "not_configured"; waiting: 0; active: 0; failed: 0 };
  storage: { driver: "local"; bytes: number; fileCount: number; maxUploadBytes: number };
  environment: { environmentLabel: "staging" | "production"; runtimeEnvironment: string };
  security: OperationsSecurity;
}

export interface BackupRecord {
  id: string;
  label: string;
  status: "recorded" | "verified" | "failed";
  note: string | null;
  createdAt: string;
  actorEmail: string;
}

export interface RestoreRecord {
  id: string;
  backupId: string;
  status: "requested" | "rejected" | "completed";
  note: string | null;
  createdAt: string;
  actorEmail: string;
  executed: false;
}

export interface DeploymentRecord {
  id: string;
  environmentLabel: "staging" | "production";
  version: string;
  note: string | null;
  deployedAt: string;
  actorEmail: string;
  deployed: false;
}

export interface IncidentRecord {
  id: string;
  title: string;
  severity: "info" | "minor" | "major";
  status: "open" | "resolved";
  summary: string;
  openedAt: string;
  resolvedAt: string | null;
  actorEmail: string;
}
