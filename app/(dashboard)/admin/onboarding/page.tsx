"use client";

import { SaasOnboardingView } from "@/components/admin/saas-onboarding-view";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export default function SaasOnboardingPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);

  return (
    <>
      <PageHeader
        title="SaaS Onboarding"
        description="Where each gym is in the nine-stage pipeline. Creating an owner, a gym, a plan, modules, a subdomain, or an active status stays on those screens."
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? <SaasOnboardingView /> : null}
    </>
  );
}
