"use client";

import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { OwnerMarketplaceProducts } from "@/components/marketplace/owner-products";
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
