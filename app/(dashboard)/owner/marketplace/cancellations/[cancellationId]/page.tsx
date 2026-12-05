"use client";

import { useParams } from "next/navigation";
import { CancellationDetail } from "@/components/marketplace/cancellation-detail";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerCancellationPage() {
  const params = useParams<{ cancellationId: string }>();
  const cancellationId = typeof params.cancellationId === "string" ? params.cancellationId : "";
  return (
    <OwnerUpiScreen
      title="Cancellation"
      description="Approve to cancel the reservation and release the stock hold. Confirm a refund only after the money has been transferred."
    >
      <CancellationDetail cancellationId={cancellationId} />
    </OwnerUpiScreen>
  );
}
