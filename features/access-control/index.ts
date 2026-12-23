// Public surface of the access-control feature. Other features, legacy folders and app/ import only from here.
export { useRoles } from "@/features/access-control/api/access-control.hooks";
export { PermissionGroups } from "@/features/access-control/components/permission-groups";
export { PlatformRoleAudit } from "@/features/access-control/components/platform-role-audit";
export { auditDetailText } from "@/features/access-control/components/platform-role-form";
export { PlatformRolesView } from "@/features/access-control/components/platform-roles-view";
