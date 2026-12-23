"use client";

import { AdminPaymentReviews } from "@/components/marketplace/admin-payment-reviews";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

const title = "Payment Reviews";
const description = "Read only. Super Admin can see a gym payment and its screenshot, and cannot approve, reject, or refund it.";

export default function AdminMarketplacePaymentsPage() {
  const user = useCurrentUser();
  if (user.data?.staff) {
    return (
      <>
        <PageHeader title={title} description={description} />
        <EmptyBlock title="Marketplace is not available for this account" />
      </>
    );
  }
  return (
    <MarketplaceScreen title={title} description={description} permission={PERMISSIONS.MANAGE_MARKETPLACE}>
      <AdminPaymentReviews />
    </MarketplaceScreen>
  );
}
