"use client";

import { useParams } from "next/navigation";
import { UserProfileView } from "@/components/admin/user-profile";

export default function UserProfilePage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  return <UserProfileView id={id} />;
}
