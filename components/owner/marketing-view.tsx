"use client";

import { useQuery } from "@tanstack/react-query";
import { MarketingCampaigns } from "@/components/owner/marketing-campaigns";
import { MarketingChallenges, MarketingLoyalty, MarketingReferrals, MarketingRewards } from "@/components/owner/marketing-loyalty";
import { MarketingCoupons, MarketingOffers } from "@/components/owner/marketing-offers";
import { MarketingSettingsForm } from "@/components/owner/marketing-settings";
import { ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getMarketing } from "@/lib/api/marketing";
import { queryKeys } from "@/lib/api/query-keys";

export function OwnerMarketing() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data ? can(PERMISSIONS.MANAGE_COMMUNICATIONS) : false;
  const settings = useQuery({ queryKey: queryKeys.marketing, queryFn: getMarketing, enabled: allowed, retry: false });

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
