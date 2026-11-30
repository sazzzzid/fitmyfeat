export const OPERATIONS_INVALID = "Operations values are not valid";
const MIB = 1024 * 1024;

export function formatMib(bytes: number): string {
  return `${(bytes / MIB).toFixed(6).replace(/\.?0+$/, "")} MiB`;
}

export function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${rest}s`;
  }
  return `${rest}s`;
}

export function redisText(status: "not_configured" | "not_checked"): string {
  return status === "not_configured"
    ? "Redis is not configured. No REDIS_URL is set."
    : "A Redis URL is set. This API did not connect.";
}

export function clientLogBody(values: { level: string; message: string; path: string }):
  | { level: "info" | "warn" | "error"; message: string; path?: string }
  | { error: string } {
  if (values.level !== "info" && values.level !== "warn" && values.level !== "error") {
    return { error: OPERATIONS_INVALID };
  }
  if (!isText(values.message, 300)) {
    return { error: OPERATIONS_INVALID };
  }
  const body: { level: "info" | "warn" | "error"; message: string; path?: string } = {
    level: values.level,
    message: values.message,
  };
  if (values.path.length > 0) {
    if (values.path.length > 256) {
      return { error: OPERATIONS_INVALID };
    }
    body.path = values.path;
  }
  return body;
}

export function backupBody(values: { label: string; status: string; note: string }):
  | { label: string; status: "recorded" | "verified" | "failed"; note?: string }
  | { error: string } {
  if (!isText(values.label, 80)) {
    return { error: OPERATIONS_INVALID };
  }
  if (values.status !== "recorded" && values.status !== "verified" && values.status !== "failed") {
    return { error: OPERATIONS_INVALID };
  }
  const note = optionalNote(values.note);
  if (typeof note !== "string" && note !== undefined) {
    return note;
  }
  return { label: values.label, status: values.status, ...(note ? { note } : {}) };
}

export function restoreBody(values: { backupId: string; confirmation: string; note: string }):
  | { backupId: string; confirmation: "RESTORE"; note?: string }
  | { error: string } {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(values.backupId)) {
    return { error: OPERATIONS_INVALID };
  }
  if (values.confirmation !== "RESTORE") {
    return { error: OPERATIONS_INVALID };
  }
  const note = optionalNote(values.note);
  if (typeof note !== "string" && note !== undefined) {
    return note;
  }
  return { backupId: values.backupId, confirmation: "RESTORE", ...(note ? { note } : {}) };
}

export function deploymentBody(values: { environmentLabel: string; version: string; note: string }):
  | { environmentLabel: "staging" | "production"; version: string; note?: string }
  | { error: string } {
  if (values.environmentLabel !== "staging" && values.environmentLabel !== "production") {
    return { error: OPERATIONS_INVALID };
  }
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(values.version)) {
    return { error: OPERATIONS_INVALID };
  }
  const note = optionalNote(values.note);
  if (typeof note !== "string" && note !== undefined) {
    return note;
  }
  return { environmentLabel: values.environmentLabel, version: values.version, ...(note ? { note } : {}) };
}

export function incidentBody(values: { title: string; severity: string; summary: string }):
  | { title: string; severity: "info" | "minor" | "major"; summary: string }
  | { error: string } {
  if (!isText(values.title, 80) || !isText(values.summary, 500)) {
    return { error: OPERATIONS_INVALID };
  }
  if (values.severity !== "info" && values.severity !== "minor" && values.severity !== "major") {
    return { error: OPERATIONS_INVALID };
  }
  return { title: values.title, severity: values.severity, summary: values.summary };
}

function optionalNote(note: string): string | undefined | { error: string } {
  if (note.length === 0) {
    return undefined;
  }
  if (!isText(note, 200)) {
    return { error: OPERATIONS_INVALID };
  }
  return note;
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}
