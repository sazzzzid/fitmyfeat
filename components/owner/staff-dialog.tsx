"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StaffForm } from "@/components/owner/staff-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { createStaff, getRoleTemplates, getStaffProfile, updateStaff, updateStaffProfile } from "@/lib/api/staff";
import type { CreateStaffRequest, StaffMember, StaffProfilePatch, UpdateStaffRequest } from "@/types/staff";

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
  const profile = useQuery({
    queryKey: queryKeys.staffProfile(staff?.id ?? ""),
    queryFn: () => getStaffProfile(staff?.id ?? ""),
    enabled: open && staff !== null,
  });
  const templates = useQuery({
    queryKey: queryKeys.roleTemplates,
    queryFn: getRoleTemplates,
    enabled: open && staff !== null,
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.staff });
    await queryClient.invalidateQueries({ queryKey: queryKeys.auditLog });
    if (staff) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.staffProfile(staff.id) });
    }
  }

  async function handleCreate(body: CreateStaffRequest) {
    await createStaff(body);
    await refresh();
    toast.add({ title: "Staff added.", type: "success" });
    onOpenChange(false);
  }

  async function handleSave(input: { accounts: UpdateStaffRequest[]; contact: StaffProfilePatch | null }) {
    if (!staff) {
      return;
    }
    for (const body of input.accounts) {
      await updateStaff(staff.id, body);
    }
    if (input.contact) {
      await updateStaffProfile(staff.id, input.contact);
    }
    await refresh();
    toast.add({ title: "Staff updated.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="pr-8">
          <DialogTitle>{staff ? `Edit ${staff.fullName}` : "Add staff"}</DialogTitle>
          <DialogDescription>
            {staff ? staff.email : "They can sign in with this email and password."}
          </DialogDescription>
        </DialogHeader>
        {open && staff && profile.isLoading ? <Skeleton className="h-48 w-full" /> : null}
        {open && staff && profile.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(profile.error)}</p>
        ) : null}
        {open && !staff ? (
          <StaffForm
            key="new"
            mode="create"
            staff={null}
            onCreate={handleCreate}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
        {open && staff && !profile.isLoading ? (
          <StaffForm
            key={staff.id}
            mode="edit"
            staff={staff}
            contact={profile.data ?? null}
            templates={templates.data?.templates ?? []}
            onCreate={handleCreate}
            onSave={handleSave}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
