export type PermissionState = "enabled" | "disabled";

export interface PlatformRole {
  name: string;
  description: string | null;
  rank: number;
  parentRole: string | null;
  platformAccess: boolean;
  supportAccess: boolean;
  privileged: boolean;
  builtIn: boolean;
  permissions: Record<string, PermissionState>;
}

export interface PlatformRoleList {
  roles: PlatformRole[];
}

export interface CreatePlatformRoleRequest {
  name: string;
  description?: string;
  rank: number;
  parentRole?: string | null;
  platformAccess: boolean;
  supportAccess: boolean;
  privileged: boolean;
}

export interface UpdatePlatformRoleRequest {
  description?: string | null;
  rank?: number;
  parentRole?: string | null;
  platformAccess?: boolean;
  supportAccess?: boolean;
  privileged?: boolean;
}

export interface PermissionGroup {
  code: string;
  name: string;
  permissions: string[];
}

export interface PermissionGroupList {
  groups: PermissionGroup[];
}

export interface PlatformRoleAuditEntry {
  id: string;
  action:
    | "role_created"
    | "role_updated"
    | "role_permission_changed"
    | "role_group_applied"
    | "role_deleted"
    | "permission_group_updated";
  targetType: "role" | "permission_group";
  targetId: string;
  actorEmail: string;
  detail: Record<string, unknown>;
  createdAt: string;
}

export interface PlatformRoleAudit {
  entries: PlatformRoleAuditEntry[];
}
