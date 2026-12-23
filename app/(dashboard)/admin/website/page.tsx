"use client";

import { WebsiteSettingsForm } from "@/components/admin/website-settings";
import { WebsiteTemplates } from "@/components/admin/website-templates";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function WebsitePage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);

  return (
    <>
      <PageHeader
        title="Website"
        description="The SaaS domain, each gym hostname, and the templates a gym can use. DNS records are instructions to copy. SSL status is the recorded state."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="space-y-6">
          <WebsiteSettingsForm />
          <WebsiteTemplates />
        </div>
      ) : null}
    </>
  );
}
