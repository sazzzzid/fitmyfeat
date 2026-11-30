"use client";

import { useParams } from "next/navigation";
import { MemberProfileScreen } from "@/components/owner/member-profile";
import { PageHeader } from "@/components/layout/page-header";

export default function MemberProfilePage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  return (
    <>
      <PageHeader title="Member" description="Account, membership, and private records stay separate." />
      <MemberProfileScreen id={id} />
    </>
  );
}
