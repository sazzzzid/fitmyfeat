"use client";

import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { ProductReservations } from "@/components/marketplace/product-reservations";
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
