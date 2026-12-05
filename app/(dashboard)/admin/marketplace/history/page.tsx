"use client";

import { AdminMarketplaceHistory } from "@/components/marketplace/admin-history";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplaceHistoryPage() {
  return (
    <MarketplaceScreen
      title="History"
      description="Newest changes first, at most 100. A row without a gym is a platform or category change."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminMarketplaceHistory />
    </MarketplaceScreen>
  );
}
