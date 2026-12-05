"use client";

import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { OwnerMarketplaceStatus } from "@/components/marketplace/owner-status";
import { PERMISSIONS } from "@/constants/permissions";

export default function OwnerMarketplacePage() {
  return (
    <MarketplaceScreen
      title="Overview"
      description="Whether this gym can sell and manage products. This page cannot change it."
      permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}
    >
      <OwnerMarketplaceStatus />
    </MarketplaceScreen>
  );
}
