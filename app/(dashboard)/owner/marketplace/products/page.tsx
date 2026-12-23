"use client";

import { MarketplaceScreen } from "@/features/marketplace/shared";
import { OwnerMarketplaceProducts } from "@/features/marketplace/catalog";
import { PERMISSIONS } from "@/constants/permissions";

export default function OwnerMarketplaceProductsPage() {
  return (
    <MarketplaceScreen
      title="Products"
      description="New products stay in draft. Publish, pause, or archive them. There is no delete."
      permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}
    >
      <OwnerMarketplaceProducts />
    </MarketplaceScreen>
  );
}
