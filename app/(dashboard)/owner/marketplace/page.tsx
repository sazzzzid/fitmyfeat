"use client";

import { MarketplaceScreen, OwnerMarketplaceStatus } from "@/features/marketplace/shared";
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
