"use client";

import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { OwnerMarketplaceAddon } from "@/components/marketplace/owner-addon";
import { PERMISSIONS } from "@/constants/permissions";

export default function OwnerMarketplaceAddonPage() {
  return (
    <MarketplaceScreen
      title="Marketplace Settings"
      description="Request the add-on or start the one trial. Payment is confirmed by the platform."
      permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}
    >
      <OwnerMarketplaceAddon />
    </MarketplaceScreen>
  );
}
