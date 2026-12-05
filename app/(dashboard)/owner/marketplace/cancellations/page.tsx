"use client";

import { Cancellations } from "@/components/marketplace/cancellations";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerCancellationsPage() {
  return (
    <OwnerUpiScreen
      title="Cancellations & Refunds"
      description="A cancellation request does not cancel the reservation until it is approved. Approval does not mark money as refunded."
    >
      <Cancellations />
    </OwnerUpiScreen>
  );
}
