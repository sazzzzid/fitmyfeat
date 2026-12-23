"use client";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock, LoadingBlock } from "@/components/layout/page-states";
import type { Permission } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";

export function MarketplaceScreen({
  title,
  description,
  permission,
  children,
}: {
  title: string;
  description: string;
  permission: Permission;
  children: React.ReactNode;
}) {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && user.data.staff == null && can(permission);

  return (
    <>
      <PageHeader title={title} description={description} />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <EmptyBlock title="Marketplace is not available for this account" /> : null}
      {allowed ? children : null}
    </>
  );
}
