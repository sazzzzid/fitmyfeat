import { PageHeader } from "@/components/layout/page-header";
import { SubscriptionOverview } from "@/components/owner/subscription-overview";

export default function OwnerSubscriptionPage() {
  return (
    <>
      <PageHeader title="Subscription" description="Choose a plan for your gym." />
      <SubscriptionOverview />
    </>
  );
}
