"use client";

import { InventoryView } from "@/features/marketplace/inventory";
import { MarketplaceScreen } from "@/features/marketplace/shared";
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
