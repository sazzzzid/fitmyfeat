"use client";

import { AdminMarketplaceCategories } from "@/components/marketplace/admin-categories";
import { MarketplaceScreen } from "@/features/marketplace/shared";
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
