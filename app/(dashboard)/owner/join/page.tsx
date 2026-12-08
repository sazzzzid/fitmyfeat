import { Suspense } from "react";
import { JoinDesk } from "@/components/owner/join-desk";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingBlock } from "@/components/layout/page-states";

export default function OwnerJoinPage() {
  return (
    <>
      <PageHeader
        title="Join"
        description="People scan this code to ask to join. Approving adds a member and does not assign a plan."
      />
      <Suspense fallback={<LoadingBlock />}>
        <JoinDesk />
      </Suspense>
    </>
  );
}
