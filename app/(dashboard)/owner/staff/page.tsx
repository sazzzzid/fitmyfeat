"use client";

import { useState } from "react";
import { StaffDialog } from "@/components/owner/staff-dialog";
import { StaffGate } from "@/components/owner/staff-gate";
import { StaffTable } from "@/components/owner/staff-table";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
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
        description="People who can sign in. Edit someone to change their name, phone, access, or password."
        actions={
          allowed ? (
            <Button type="button" onClick={() => openDialog(null)}>
              Add staff
            </Button>
          ) : undefined
        }
      />
      {allowed ? (
        <StaffGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
          <StaffTable onEdit={(staff) => openDialog(staff)} />
        </StaffGate>
      ) : (
        <ForbiddenBlock />
      )}
      {allowed ? <StaffDialog open={dialogOpen} staff={editing} onOpenChange={setDialogOpen} /> : null}
    </>
  );
}
