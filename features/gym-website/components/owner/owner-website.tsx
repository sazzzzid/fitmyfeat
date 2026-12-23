"use client";

import { WebsiteContentEditor } from "@/features/gym-website/components/owner/website-content-editor";
import { WebsiteDomainPanel } from "@/features/gym-website/components/owner/website-domain-panel";
import { WebsiteMedia } from "@/features/gym-website/components/owner/website-media";
import { LogoTile } from "@/components/layout/gym-logo-tile";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { ActiveGymSetupGate } from "@/features/gym-setup";
import { QueryResult } from "@/components/layout/page-states";
import { useMyWebsite, useMyWebsiteTemplates } from "@/features/gym-website/api/gym-website.hooks";

export function OwnerWebsite() {
  return (
    <ActiveGymSetupGate>
      <WebsiteBody />
    </ActiveGymSetupGate>
  );
}

function WebsiteBody() {
  const website = useMyWebsite();
  const templates = useMyWebsiteTemplates();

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
