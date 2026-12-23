import { PageHeader } from "@/components/layout/page-header";
import { SubscriptionOverview } from "@/features/subscriptions";

export default function OwnerSubscriptionPage() {
  return (
    <>
      <PageHeader title="Subscription" description="Choose a plan for your gym." />
      <SubscriptionOverview />
    </>
  );
}
