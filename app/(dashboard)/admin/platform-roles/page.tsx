"use client";

import { PermissionGroups } from "@/components/admin/permission-groups";
import { PlatformRoleAudit } from "@/components/admin/platform-role-audit";
import { PlatformRolesView } from "@/components/admin/platform-roles-view";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function PlatformRolesPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.MANAGE_ROLES);

  return (
    <>
      <PageHeader
        title="Platform roles"
        description="Operator roles, their rank and parent, and the permissions each one can use. Gym staff templates stay on Role templates."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="space-y-6">
          <PlatformRolesView />
          <PermissionGroups />
          <PlatformRoleAudit />
        </div>
      ) : null}
    </>
  );
}
