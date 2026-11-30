"use client";

import { useQuery } from "@tanstack/react-query";
import { WebsiteContentEditor } from "@/components/owner/website-content-editor";
import { WebsiteDomainPanel } from "@/components/owner/website-domain-panel";
import { WebsiteMedia } from "@/components/owner/website-media";
import { LogoTile } from "@/components/owner/gym-logo-tile";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getMyWebsite, getMyWebsiteTemplates } from "@/lib/api/gym-website";
import { queryKeys } from "@/lib/api/query-keys";

export function OwnerWebsite() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data ? can(PERMISSIONS.MANAGE_GYM_SETUP) : false;
  const website = useQuery({ queryKey: queryKeys.gymWebsite, queryFn: getMyWebsite, enabled: allowed, retry: false });
  const templates = useQuery({ queryKey: queryKeys.gymWebsiteTemplates, queryFn: getMyWebsiteTemplates, enabled: allowed, retry: false });

  if (!user.data) {
    return null;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }

  return (
    <QueryResult isLoading={website.isLoading} isError={website.isError} error={website.error} onRetry={() => void website.refetch()}>
      {website.data ? (
        <div className="space-y-6">
          <Branding branding={website.data.branding} />
          <WebsiteDomainPanel domain={website.data.domain} templates={templates.data?.templates ?? []} />
          <WebsiteContentEditor key={JSON.stringify(website.data.content)} content={website.data.content} />
          <WebsiteMedia gallery={website.data.gallery} testimonials={website.data.testimonials} />
        </div>
      ) : null}
    </QueryResult>
  );
}

function Branding({ branding }: { branding: { gymName: string | null; logoValue: string | null; primaryColor: string; accentColor: string } }) {
  return (
    <DashboardCard title={branding.gymName ?? "Unnamed gym"}>
      <div className="flex items-center gap-4">
        <LogoTile name={branding.gymName} logoValue={branding.logoValue} />
        <div className="space-y-1 text-sm">
          <p className="flex items-center gap-2">
            <span className="size-3 rounded-full border border-border" style={{ backgroundColor: branding.primaryColor }} />
            <span className="text-muted-foreground">{branding.primaryColor}</span>
          </p>
          <p className="flex items-center gap-2">
            <span className="size-3 rounded-full border border-border" style={{ backgroundColor: branding.accentColor }} />
            <span className="text-muted-foreground">{branding.accentColor}</span>
          </p>
        </div>
      </div>
    </DashboardCard>
  );
}
