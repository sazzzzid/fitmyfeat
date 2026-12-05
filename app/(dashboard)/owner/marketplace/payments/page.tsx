"use client";

import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";
import { PaymentQueue } from "@/components/marketplace/payment-queue";

export default function OwnerMarketplacePaymentsPage() {
  return (
    <OwnerUpiScreen
      title="Payment Verification"
      description="Open reviews only. Check each payment in your bank or UPI app before you verify it. A screenshot is not proof that the money arrived."
    >
      <PaymentQueue />
    </OwnerUpiScreen>
  );
}
