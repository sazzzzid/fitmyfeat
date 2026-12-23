"use client";

import { MarketplaceScreen } from "@/features/marketplace/shared";
import { SellerProfileView } from "@/features/marketplace/seller";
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
