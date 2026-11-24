"use client";

import { useState } from "react";
import { PlanDialog } from "@/components/admin/plan-dialog";
import { PlansTable } from "@/components/admin/plans-table";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import type { Plan } from "@/types/plan";

export default function AdminPlansPage() {
  const { can } = usePermissions();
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
        description="Manage the plans gym owners can choose."
        actions={
          can(PERMISSIONS.MANAGE_PLANS) ? (
            <Button type="button" className="h-9" onClick={() => openDialog(null)}>
              New plan
            </Button>
          ) : null
        }
      />
      <PlansTable onEdit={openDialog} />
      <PlanDialog open={dialogOpen} plan={editing} onOpenChange={setDialogOpen} />
    </>
  );
}
