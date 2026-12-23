import { queryOptions } from "@tanstack/react-query";
import { accessControlKeys } from "@/features/access-control/api/access-control.keys";
import { getPermissionGroups, getPlatformRoleAudit, getPlatformRoles } from "@/features/access-control/api/platform-roles.fetchers";
import { getRoles } from "@/features/access-control/api/roles.fetchers";

export function rolesQuery() {
  return queryOptions({
    queryKey: accessControlKeys.roles,
    queryFn: getRoles,
  });
}

export function permissionGroupsQuery() {
  return queryOptions({
    queryKey: accessControlKeys.permissionGroups,
    queryFn: getPermissionGroups,
  });
}

export function platformRoleAuditQuery() {
  return queryOptions({
    queryKey: accessControlKeys.platformRoleAudit,
    queryFn: getPlatformRoleAudit,
  });
}

export function platformRolesQuery() {
  return queryOptions({
    queryKey: accessControlKeys.platformRoles,
    queryFn: getPlatformRoles,
  });
}
