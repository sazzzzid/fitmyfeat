"use client";

import { useState } from "react";
import { StaffDialog } from "@/components/owner/staff-dialog";
import { StaffGate } from "@/components/owner/staff-gate";
import { StaffTable } from "@/components/owner/staff-table";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import type { StaffMember } from "@/types/staff";

export default function OwnerStaffPage() {
  const { can } = usePermissions();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);

  function openDialog(staff: StaffMember | null) {
    setEditing(staff);
    setDialogOpen(true);
  }

  return (
    <>
      <PageHeader title="Staff" description="People who can sign in to this gym." />
      <StaffGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button type="button" className="h-9" onClick={() => openDialog(null)}>
              Add staff
            </Button>
          </div>
          <StaffTable onEdit={(staff) => openDialog(staff)} />
        </div>
      </StaffGate>
      <StaffDialog open={dialogOpen} staff={editing} onOpenChange={setDialogOpen} />
    </>
  );
}
