"use client";

import { Complaints } from "@/components/marketplace/complaints";
import { OwnerUpiScreen } from "@/components/marketplace/owner-upi-screen";

export default function OwnerComplaintsPage() {
  return (
    <OwnerUpiScreen
      title="Customer Complaints"
      description="Record a member's complaint. The gym owner can add notes and images. Status is not changed here, and no message is sent."
    >
      <Complaints />
    </OwnerUpiScreen>
  );
}
