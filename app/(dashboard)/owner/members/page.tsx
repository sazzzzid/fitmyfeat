import { Suspense } from "react";
import { MembersView } from "@/components/owner/members-view";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingBlock } from "@/components/layout/page-states";

export default function OwnerMembersPage() {
  return (
    <>
      <PageHeader title="Members" description="Accounts, memberships, and private records for people at this gym. Members do not get a login." />
      <Suspense fallback={<LoadingBlock />}>
        <MembersView />
      </Suspense>
    </>
  );
}
