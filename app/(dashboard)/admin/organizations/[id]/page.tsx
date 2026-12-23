"use client";

import { useParams } from "next/navigation";
import { GymFeatures, OrganizationProfile } from "@/features/organizations";

export default function OrganizationPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  return (
    <OrganizationProfile id={id} gymFeatures={<GymFeatures gymId={id} />} />
  );
}
