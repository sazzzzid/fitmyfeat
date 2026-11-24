"use client";

import { useQueryClient } from "@tanstack/react-query";
import { StaffForm } from "@/components/owner/staff-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { queryKeys } from "@/lib/api/query-keys";
import { createStaff, updateStaff } from "@/lib/api/staff";
import type { CreateStaffRequest, StaffMember, UpdateStaffRequest } from "@/types/staff";

const PATCH_TOAST = {
  details: "Staff updated.",
  template: "Template applied.",
  flags: "Access updated.",
  password: "Password updated.",
} as const;

export function StaffDialog({
  open,
  staff,
  onOpenChange,
}: {
  open: boolean;
  staff: StaffMember | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.staff });
    await queryClient.invalidateQueries({ queryKey: queryKeys.auditLog });
  }

  async function handleCreate(body: CreateStaffRequest) {
    await createStaff(body);
    await refresh();
    toast.add({ title: "Staff added.", type: "success" });
    onOpenChange(false);
  }

  async function handlePatch(body: UpdateStaffRequest, kind: keyof typeof PATCH_TOAST) {
    if (!staff) {
      return;
    }
    await updateStaff(staff.id, body);
    await refresh();
    toast.add({ title: PATCH_TOAST[kind], type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{staff ? `Edit ${staff.fullName}` : "Add staff"}</DialogTitle>
          <DialogDescription>
            {staff
              ? "Details, access, and password are saved separately."
              : "They can sign in with this email and password."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <StaffForm
            key={staff?.id ?? "new"}
            mode={staff ? "edit" : "create"}
            staff={staff}
            onCreate={handleCreate}
            onPatch={handlePatch}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
