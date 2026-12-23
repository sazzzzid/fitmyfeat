"use client";

import { AdminProductPolicies } from "@/components/marketplace/admin-policies";
import { MarketplaceScreen } from "@/features/marketplace/shared";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplacePoliciesPage() {
  return (
    <MarketplaceScreen
      title="Marketplace Policies"
      description="Active phrases are checked in the product name, brand, and description."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminProductPolicies />
    </MarketplaceScreen>
  );
}
