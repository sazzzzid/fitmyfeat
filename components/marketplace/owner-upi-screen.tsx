"use client";

import { MarketplaceScreen } from "@/components/marketplace/marketplace-screen";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";

export function OwnerUpiScreen({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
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
    <MarketplaceScreen title={title} description={description} permission={PERMISSIONS.MANAGE_GYM_MARKETPLACE}>
      {children}
    </MarketplaceScreen>
  );
}
