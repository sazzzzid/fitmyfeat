"use client";

import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { SellerProfileView } from "@/components/marketplace/seller-profile";
import { PERMISSIONS } from "@/constants/permissions";

export default function OwnerMarketplaceSellerPage() {
  return (
    <MarketplaceScreen
      title="Payment Settings (UPI)"
      description="Members pay the gym directly. FitMyFeat does not collect this money."
      permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}
    >
      <SellerProfileView />
    </MarketplaceScreen>
  );
}
