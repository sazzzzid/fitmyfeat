"use client";

import { useState } from "react";
import { hasAnyMemberCapability, memberCapabilities } from "@/lib/session/member-capabilities";
import { MembersGate } from "@/components/owner/members-gate";
import { ProductDialog } from "@/components/owner/product-dialog";
import { ProductsList } from "@/components/owner/products-list";
import { EmptyBlock, ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import type { MembershipProduct } from "@/types/membership-product";

export default function OwnerMembershipProductsPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MembershipProduct | null>(null);

  function openDialog(product: MembershipProduct | null) {
    setEditing(product);
    setDialogOpen(true);
  }

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data, PERMISSIONS.MEMBERSHIP_PLANS);

  return (
    <>
      <PageHeader
        title="Membership Plans"
        description="What your gym sells. A saved membership keeps its own name, price, and length."
        actions={
          capabilities.create ? (
            <Button type="button" className="h-9" onClick={() => openDialog(null)}>
              New product
            </Button>
          ) : null
        }
      />
      {hasAnyMemberCapability(capabilities) ? (
        <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
          {capabilities.view ? (
            <ProductsList canManage={capabilities.manage} onEdit={openDialog} />
          ) : (
            <EmptyBlock title="Viewing is turned off for this account." />
          )}
        </MembersGate>
      ) : (
        <ForbiddenBlock />
      )}
      <ProductDialog open={dialogOpen} product={editing} onOpenChange={setDialogOpen} />
    </>
  );
}
