"use client";

import { useParams } from "next/navigation";
import { CounterDesk } from "@/components/marketplace/counter-desk";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerMarketplacePickupPage() {
  const params = useParams<{ reservationId: string }>();
  const reservationId = typeof params.reservationId === "string" ? params.reservationId : "";
  return (
    <OwnerUpiScreen
      title="Pickup"
      description="Collect the remaining balance, then hand the product over. Membership and branch warnings do not block pickup."
    >
      <CounterDesk reservationId={reservationId} />
    </OwnerUpiScreen>
  );
}
