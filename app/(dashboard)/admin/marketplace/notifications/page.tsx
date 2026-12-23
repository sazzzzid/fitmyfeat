"use client";

import { MarketplaceNotifications } from "@/components/marketplace/marketplace-notifications";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

const title = "Notifications";
const description = "Platform notices only. A complaint can also appear for the gym owner. Nothing here is sent to a member.";

export default function AdminMarketplaceNotificationsPage() {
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
      <MarketplaceNotifications scope="admin" />
    </MarketplaceScreen>
  );
}
