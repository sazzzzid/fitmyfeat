"use client";

import { MarketingCampaigns } from "@/features/marketing/components/marketing-campaigns";
import { MarketingChallenges, MarketingLoyalty, MarketingReferrals, MarketingRewards } from "@/features/marketing/components/marketing-loyalty";
import { MarketingCoupons, MarketingOffers } from "@/features/marketing/components/marketing-offers";
import { MarketingSettingsForm } from "@/features/marketing/components/marketing-settings";
import { ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { useMarketingSettings } from "@/features/marketing/api/marketing.hooks";

export function OwnerMarketing() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data ? can(PERMISSIONS.MARKETING) : false;
  const settings = useMarketingSettings(allowed);

  if (!user.data) return null;
  if (!allowed) return <ForbiddenBlock />;

  return (
    <QueryResult isLoading={settings.isLoading} isError={settings.isError} error={settings.error} onRetry={() => void settings.refetch()}>
      {settings.data ? (
        <div className="space-y-6">
          <MarketingSettingsForm key={JSON.stringify(settings.data)} settings={settings.data} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <MarketingOffers />
            <MarketingCoupons />
          </div>
          <MarketingCampaigns />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <MarketingLoyalty />
            <MarketingReferrals />
            <MarketingChallenges />
            <MarketingRewards />
          </div>
        </div>
      ) : null}
    </QueryResult>
  );
}
