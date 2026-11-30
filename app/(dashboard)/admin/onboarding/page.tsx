"use client";

import { SaasOnboardingView } from "@/components/admin/saas-onboarding-view";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";

export default function SaasOnboardingPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);

  return (
    <>
      <PageHeader
        title="SaaS onboarding"
        description="Where each gym is in the nine-stage pipeline. Creating an owner, a gym, a plan, modules, a subdomain, or an active status stays on those screens."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? <SaasOnboardingView /> : null}
    </>
  );
}
