"use client";

import { AdminCatalogProducts } from "@/components/marketplace/admin-products";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplaceProductsPage() {
  return (
    <MarketplaceScreen
      title="Product Moderation"
      description="Review products from every gym. Reinstate returns a product to approved. The gym publishes it again."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminCatalogProducts />
    </MarketplaceScreen>
  );
}
