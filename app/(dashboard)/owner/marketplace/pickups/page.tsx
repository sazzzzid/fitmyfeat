"use client";

import { CounterQueue } from "@/components/marketplace/counter-queue";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerMarketplacePickupsPage() {
  return (
    <OwnerUpiScreen
      title="Pickup Management"
      description="Verified reservations are not picked up yet. Stock decreases only when handover succeeds, and only once."
    >
      <CounterQueue />
    </OwnerUpiScreen>
  );
}
