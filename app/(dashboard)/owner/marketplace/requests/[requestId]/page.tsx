"use client";

import { useParams } from "next/navigation";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";
import { ProductRequestDetail } from "@/components/marketplace/product-request-detail";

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
