"use client";

import { useParams } from "next/navigation";
import { GymFeatures } from "@/components/admin/gym-features";
import { OrganizationProfile } from "@/components/admin/organization-profile";

export default function OrganizationPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  return (
    <OrganizationProfile id={id} gymFeatures={<GymFeatures gymId={id} />} />
  );
}
