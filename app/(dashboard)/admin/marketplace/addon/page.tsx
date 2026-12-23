"use client";

import { AdminAddonCatalog } from "@/components/marketplace/admin-addon-catalog";
import { MarketplaceScreen } from "@/features/marketplace/shared";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplaceAddonPage() {
  return (
    <MarketplaceScreen
      title="Add-on Management"
      description="One catalog for every gym. A saved price does not change an add-on that was already purchased."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminAddonCatalog />
    </MarketplaceScreen>
  );
}
