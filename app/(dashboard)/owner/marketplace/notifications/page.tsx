"use client";

import { MarketplaceNotifications } from "@/components/marketplace/marketplace-notifications";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerMarketplaceNotificationsPage() {
  return (
    <OwnerUpiScreen
      title="Notifications"
      description="Opening this list can note that marketplace access ends within 7 days. That is not a message to the member."
    >
      <MarketplaceNotifications scope="owner" />
    </OwnerUpiScreen>
  );
}
