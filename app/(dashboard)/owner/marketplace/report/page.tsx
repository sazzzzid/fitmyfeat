"use client";

import { OwnerMarketplaceReportView } from "@/features/marketplace/activity";
import { OwnerUpiScreen } from "@/features/marketplace/payments";

export default function OwnerMarketplaceReportPage() {
  return (
    <OwnerUpiScreen
      title="Reports & Analytics"
      description="These counts and amounts come from the server. The sale value is the product total, not the advance plus the balance."
    >
      <OwnerMarketplaceReportView />
    </OwnerUpiScreen>
  );
}
