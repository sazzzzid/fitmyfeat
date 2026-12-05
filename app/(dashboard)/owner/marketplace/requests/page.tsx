"use client";

import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";
import { ProductRequests } from "@/components/marketplace/product-requests";

export default function OwnerProductRequestsPage() {
  return (
    <OwnerUpiScreen
      title="Product Requests"
      description="Record what a member asked for. A request is not an order, a reservation, or a payment."
    >
      <ProductRequests />
    </OwnerUpiScreen>
  );
}
