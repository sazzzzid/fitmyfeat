"use client";

import { AdminMarketplaceGyms } from "@/components/marketplace/admin-gyms";
import { MarketplaceScreen } from "@/features/marketplace/shared";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminMarketplaceGymsPage() {
  return (
    <MarketplaceScreen
      title="Gym Access"
      description="Gym permission, the owner product grant, and suspension are separate. The add-on comes from the current subscription."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminMarketplaceGyms />
    </MarketplaceScreen>
  );
}
