import type { Permission } from "@/constants/permissions";

/** One row from GET /admin/gyms/:gymId/permissions. Order is the server order. */
export interface GymFeaturePermissionRow {
  permission: Permission;
  enabled: boolean;
}

export interface GymFeaturePermissions {
  gymId: string;
  permissions: GymFeaturePermissionRow[];
}

/** PATCH body. `enabled` is a boolean, not the strings "enabled" or "disabled". */
export interface UpdateGymFeaturePermissionRequest {
  permission: Permission;
  enabled: boolean;
}

export interface UpdateGymFeaturePermissionResponse {
  gymId: string;
  permission: Permission;
  enabled: boolean;
}

export interface GymFeaturePermissionAuditEntry {
  id: string;
  gymId: string;
  actorEmail: string;
  action: string;
  permission: string;
  oldValue: boolean;
  newValue: boolean;
  createdAt: string;
}

export interface GymFeaturePermissionAudit {
  entries: GymFeaturePermissionAuditEntry[];
  nextCursor: string | null;
}
