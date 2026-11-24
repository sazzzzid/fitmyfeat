import { Suspense } from "react";
import { MembersView } from "@/components/owner/members-view";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingBlock } from "@/components/layout/page-states";

export default function OwnerMembersPage() {
  return (
    <>
      <PageHeader title="Members" description="People at your gym and their memberships." />
      <Suspense fallback={<LoadingBlock />}>
        <MembersView />
      </Suspense>
    </>
  );
}
