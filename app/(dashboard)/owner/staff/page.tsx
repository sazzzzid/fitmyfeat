"use client";

import { useState } from "react";
import { StaffDialog } from "@/components/owner/staff-dialog";
import { StaffGate } from "@/components/owner/staff-gate";
import { StaffManagement } from "@/components/owner/staff-management";
import { StaffTable } from "@/components/owner/staff-table";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import type { StaffMember } from "@/types/staff";

export default function OwnerStaffPage() {
  const { can } = usePermissions();
  const currentUser = useCurrentUser();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const allowed = can(PERMISSIONS.MANAGE_STAFF);

  function openDialog(staff: StaffMember | null) {
    setEditing(staff);
    setDialogOpen(true);
  }

  if (!currentUser.data) {
    return null;
  }

  return (
    <>
      <PageHeader
        title="Staff & Trainers"
        description="Accounts, rosters, shifts, attendance, leave, and one trainer per member."
      />
      {allowed ? (
        <StaffGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" className="h-9" onClick={() => openDialog(null)}>
                  Add staff
                </Button>
              </div>
              <StaffTable onEdit={(staff) => openDialog(staff)} />
            </div>
            <StaffManagement />
          </div>
        </StaffGate>
      ) : (
        <ForbiddenBlock />
      )}
      {allowed ? <StaffDialog open={dialogOpen} staff={editing} onOpenChange={setDialogOpen} /> : null}
    </>
  );
}
