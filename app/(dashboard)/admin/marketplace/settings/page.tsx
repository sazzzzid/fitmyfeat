"use client";

import { AdminMarketplaceSettings } from "@/components/marketplace/admin-settings";
import { MarketplaceScreen } from "@/features/marketplace/shared";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplaceSettingsPage() {
  return (
    <MarketplaceScreen
      title="Marketplace Settings"
      description="One switch for the whole platform. Turning it on does not enable a gym."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminMarketplaceSettings />
    </MarketplaceScreen>
  );
}
