"use client";

import { OwnerMarketplaceReportView } from "@/components/marketplace/marketplace-report";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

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
