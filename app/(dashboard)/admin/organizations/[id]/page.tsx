"use client";

import { useParams } from "next/navigation";
import { OrganizationProfile } from "@/components/admin/organization-profile";

export default function OrganizationPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  return <OrganizationProfile id={id} />;
}
