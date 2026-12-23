"use client";

import { MarketplaceScreen } from "@/features/marketplace/shared";
import { ProductReservations } from "@/features/marketplace/reservations";
import { PERMISSIONS } from "@/constants/permissions";

export default function OwnerMarketplaceReservationsPage() {
  return (
    <MarketplaceScreen
      title="Reservations"
      description="Quote the advance, then create one reservation for a member. The quote amounts are the amounts due."
      permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}
    >
      <ProductReservations />
    </MarketplaceScreen>
  );
}
