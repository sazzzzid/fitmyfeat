"use client";

import { MarketplaceAudit } from "@/components/marketplace/marketplace-audit";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

const title = "Audit Log";
const description = "The newest 100 events across gyms. Events cannot be edited or deleted.";

export default function AdminMarketplaceAuditPage() {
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
      <MarketplaceAudit scope="admin" />
    </MarketplaceScreen>
  );
}
