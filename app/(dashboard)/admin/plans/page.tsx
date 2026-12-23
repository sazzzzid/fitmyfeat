"use client";

import { useState } from "react";
import { PlanDialog } from "@/components/admin/plan-dialog";
import { PlansTable } from "@/components/admin/plans-table";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import type { Plan } from "@/types/plan";

export default function AdminPlansPage() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.MANAGE_PLANS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);

  function openDialog(plan: Plan | null) {
    setEditing(plan);
    setDialogOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Plans"
        description="Catalog price tells an upgrade from a downgrade. Inactive plans stay here and are hidden from gym owners."
        actions={
          allowed ? (
            <Button type="button" className="h-9" onClick={() => openDialog(null)}>
              New plan
            </Button>
          ) : null
        }
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? <PlansTable onEdit={openDialog} /> : null}
      <PlanDialog open={dialogOpen} plan={editing} onOpenChange={setDialogOpen} />
    </>
  );
}
