import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const accessControlKeys = {
  roles: queryKeyRoots.roles,
  platformRoles: queryKeyRoots.platformRoles,
  permissionGroups: queryKeyRoots.permissionGroups,
  platformRoleAudit: [...queryKeyRoots.platformRoles, "audit"] as const,
};
