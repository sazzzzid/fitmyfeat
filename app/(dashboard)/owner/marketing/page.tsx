import { OwnerMarketing } from "@/components/owner/marketing-view";
import { PageHeader } from "@/components/layout/page-header";

export default function OwnerMarketingPage() {
  return (
    <>
      <PageHeader
        title="Marketing"
        description="Campaigns are recorded and are not delivered. Discounts are percents."
      />
      <OwnerMarketing />
    </>
  );
}
