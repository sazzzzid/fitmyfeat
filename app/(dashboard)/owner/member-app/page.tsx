import { OwnerMemberApp } from "@/components/owner/member-app-view";
import { PageHeader } from "@/components/layout/page-header";

export default function OwnerMemberAppPage() {
  return (
    <>
      <PageHeader
        title="Member App"
        description="What members can see. Notifications and messages stay on this page and are not sent."
      />
      <OwnerMemberApp />
    </>
  );
}
