export type AuditScope = "platform" | "gym";

export type AuditAction =
  | "staff_created"
  | "staff_updated"
  | "staff_disabled"
  | "staff_enabled"
  | "template_updated";

export type AuditTargetType = "staff" | "role_template";

export interface AuditEntry {
  id: string;
  action: AuditAction;
  actorEmail: string;
  targetType: AuditTargetType;
  targetId: string;
  detail: unknown;
  createdAt: string;
}

export interface AuditLogResponse {
  entries: AuditEntry[];
  nextCursor?: string | null;
}
