"use client";

import { PlatformSettingsView } from "@/components/admin/platform-settings-view";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function PlatformSettingsPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.MANAGE_ROLES);

  return (
    <>
      <PageHeader
        title="Platform configuration"
        description="SaaS settings for this platform. Secrets, mail delivery, and the server environment stay outside this page."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? <PlatformSettingsView /> : null}
    </>
  );
}
