"use client";

import { useParams } from "next/navigation";
import { OwnerUpiScreen } from "@/features/marketplace/payments";
import { ProductRequestDetail } from "@/features/marketplace/support";

export default function OwnerProductRequestPage() {
  const params = useParams<{ requestId: string }>();
  const requestId = typeof params.requestId === "string" ? params.requestId : "";
  return (
    <OwnerUpiScreen
      title="Product request"
      description="Update the request, attach images, or link a draft product. Nothing here reserves stock or takes payment."
    >
      <ProductRequestDetail requestId={requestId} />
    </OwnerUpiScreen>
  );
}
