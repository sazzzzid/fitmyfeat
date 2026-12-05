"use client";

import { useParams } from "next/navigation";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";
import { PaymentDetail } from "@/components/marketplace/payment-detail";

export default function OwnerMarketplacePaymentPage() {
  const params = useParams<{ reservationId: string }>();
  const reservationId = typeof params.reservationId === "string" ? params.reservationId : "";
  return (
    <OwnerUpiScreen
      title="Payment"
      description="The advance and UPI account are the ones stored on the reservation. Check your bank or UPI app before you verify a payment."
    >
      <PaymentDetail reservationId={reservationId} />
    </OwnerUpiScreen>
  );
}
