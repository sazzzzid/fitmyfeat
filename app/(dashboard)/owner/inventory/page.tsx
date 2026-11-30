"use client";

import { OwnerInventory } from "@/components/owner/inventory-view";
import { MembersGate } from "@/components/owner/members-gate";
import { PageHeader } from "@/components/layout/page-header";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";

export default function OwnerInventoryPage() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader
        title="Inventory & Equipment"
        description="Equipment and stock are separate. A purchase increases stock and does not create an expense."
      />
      <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)} blocked="Inventory management requires an active gym.">
        <OwnerInventory />
      </MembersGate>
    </>
  );
}
