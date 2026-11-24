import { Suspense } from "react";
import { SubscriptionsView } from "@/components/admin/subscriptions-view";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingBlock } from "@/components/layout/page-states";

export default function AdminSubscriptionsPage() {
  return (
    <>
      <PageHeader
        title="Subscriptions"
        description="Record payments and renewals, or mark a pending request as failed."
      />
      <Suspense fallback={<LoadingBlock />}>
        <SubscriptionsView />
      </Suspense>
    </>
  );
}
