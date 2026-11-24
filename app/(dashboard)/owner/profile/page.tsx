import { PageHeader } from "@/components/layout/page-header";
import { OwnerProfileView } from "@/components/owner/owner-profile-view";

export default function OwnerProfilePage() {
  return (
    <>
      <PageHeader title="Profile" description="Manage your account and gym information." />
      <OwnerProfileView />
    </>
  );
}
