export type AuditCategory = "platform" | "organization" | "permission" | "tenant" | "subscription" | "support" | "admin";

export interface AuditEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  gymId: string | null;
  actorEmail: string;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogin {
  id: string;
  result: "success" | "invalid_credentials" | "disabled" | "locked";
  email: string;
  createdAt: string;
}

export interface UserAuditLogin {
  id: string;
  result: AuditLogin["result"];
  createdAt: string;
}

export type SecurityAlert =
  | { kind: "repeated_failed_sign_in"; email: string | null; count: number; windowMinutes: number }
  | { kind: "locked_sign_in" | "disabled_sign_in"; email: string; createdAt: string };

export interface AuditSession {
  id: string;
  email: string;
  createdAt: string;
  revokedAt: string | null;
}

export interface ApiAccessEntry {
  occurredAt: string;
  method: string;
  path: string;
  statusCode: number;
}

export interface DataAccessRecord {
  id: string;
  resourceType: "organization" | "user";
  resourceId: string;
  action: "view";
  actorEmail: string;
  createdAt: string;
}
