"use client";

import { EquipmentPanel } from "@/components/owner/equipment-panel";
import { StockPanel } from "@/components/owner/stock-panel";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";

export function OwnerInventory() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data ? can(PERMISSIONS.MANAGE_GYM_SETUP) : false;

  if (!user.data) return null;
  if (!allowed) return <ForbiddenBlock />;

  return (
    <div className="space-y-6">
      <EquipmentPanel />
      <StockPanel />
    </div>
  );
}
