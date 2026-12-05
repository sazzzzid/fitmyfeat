"use client";

import { InventoryView } from "@/components/marketplace/inventory-view";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PERMISSIONS } from "@/constants/permissions";

export default function OwnerMarketplaceInventoryPage() {
  return (
    <MarketplaceScreen
      title="Inventory Management"
      description="Stock on hand, reserved holds, and what can still be reserved. Available is not typed into this table."
      permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}
    >
      <InventoryView />
    </MarketplaceScreen>
  );
}
