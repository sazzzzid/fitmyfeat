"use client";

import { useParams } from "next/navigation";
import { AdminPaymentReview } from "@/components/marketplace/admin-payment-reviews";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

const title = "Payment review";
const description = "Read only. There is no approve, reject, or refund action on this screen.";

export default function AdminMarketplacePaymentPage() {
  const user = useCurrentUser();
  const params = useParams<{ reservationId: string }>();
  const reservationId = typeof params.reservationId === "string" ? params.reservationId : "";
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
      <AdminPaymentReview reservationId={reservationId} />
    </MarketplaceScreen>
  );
}
