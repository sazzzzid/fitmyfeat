"use client";

import { useParams } from "next/navigation";
import { AdminGymAddon } from "@/components/marketplace/admin-gym-addon";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PERMISSIONS } from "@/constants/permissions";

export default function AdminGymMarketplaceAddonPage() {
  const params = useParams<{ gymId: string }>();
  const gymId = typeof params.gymId === "string" ? params.gymId : "";
  return (
    <MarketplaceScreen
      title="Gym add-on"
      description="Assign, renew, suspend, or grant marketplace access for this gym. The server keeps the price snapshot."
      permission={PERMISSIONS.MANAGE_MARKETPLACE}
    >
      <AdminGymAddon gymId={gymId} />
    </MarketplaceScreen>
  );
}
