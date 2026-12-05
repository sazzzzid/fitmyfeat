"use client";

import { MarketplaceAudit } from "@/components/marketplace/marketplace-audit";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerMarketplaceAuditPage() {
  return (
    <OwnerUpiScreen
      title="Audit Log"
      description="The newest 100 events for this gym. Events cannot be edited or deleted."
    >
      <MarketplaceAudit scope="owner" />
    </OwnerUpiScreen>
  );
}
