"use client";

import { AdminComplaints } from "@/components/marketplace/admin-complaints";
import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

const title = "Complaints";
const description = "Investigate complaints. Escalated status and the 7-day flag are separate, and neither sends a message to the member.";

export default function AdminComplaintsPage() {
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
      <AdminComplaints />
    </MarketplaceScreen>
  );
}
