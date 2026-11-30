import type { Permission } from "@/constants/permissions";

export type PermissionState = "enabled" | "disabled";

export type RolePermissions = Record<Permission, PermissionState>;

export interface Role {
  name: string;
  permissions: RolePermissions;
}

export interface RolesResponse {
  roles: Role[];
}
