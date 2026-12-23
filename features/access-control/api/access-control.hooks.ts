"use client";

import { useQuery } from "@tanstack/react-query";
import { permissionGroupsQuery, platformRoleAuditQuery, platformRolesQuery, rolesQuery } from "@/features/access-control/api/access-control.queries";

export function useRoles(enabled: boolean) {
  return useQuery({ ...rolesQuery(), enabled });
}

export function usePermissionGroups() {
  return useQuery(permissionGroupsQuery());
}

export function usePlatformRoleAudit() {
  return useQuery(platformRoleAuditQuery());
}

export function usePlatformRoles() {
  return useQuery(platformRolesQuery());
}
