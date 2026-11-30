"use client";

import { ActiveGymSetupGate } from "@/components/owner/active-gym-setup-gate";
import { EquipmentPanel } from "@/components/owner/equipment-panel";
import { StockPanel } from "@/components/owner/stock-panel";

export function OwnerInventory() {
  return (
    <ActiveGymSetupGate>
      <div className="space-y-6">
        <EquipmentPanel />
        <StockPanel />
      </div>
    </ActiveGymSetupGate>
  );
}
