"use client";

import { AdminMarketplaceCategories } from "@/components/marketplace/admin-categories";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplaceCategoriesPage() {
  return (
    <MarketplaceScreen
      title="Categories"
      description="Owners can use active categories. There is no delete."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminMarketplaceCategories />
    </MarketplaceScreen>
  );
}
