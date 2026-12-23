"use client";

import { AdminMarketplaceReportView } from "@/components/marketplace/marketplace-report";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

const title = "Marketplace Overview";
const description = "Counts only. This report has no revenue, commission, or tax.";

export default function AdminMarketplaceReportPage() {
  const user = useCurrentUser();
  if (user.data?.staff) {
    return (
      <>
        <PageHeader title={title} description={description} />
        <EmptyBlock title="Marketplace is not available for this account" />
      </>
    );
  }
  return (
    <MarketplaceScreen title={title} description={description} permission={PERMISSIONS.MANAGE_MARKETPLACE}>
      <AdminMarketplaceReportView />
    </MarketplaceScreen>
  );
}
