"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  EMPTY_MEMBER_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type MemberFormValues,
} from "@/components/owner/member-form-schema";
import { MemberForm } from "@/components/owner/member-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createMember, updateMember } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import type { Member } from "@/types/member";

/** `member` null means create; a member means edit. */
export function MemberDialog({
  open,
  member,
  onOpenChange,
}: {
  open: boolean;
  member: Member | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  async function save(values: MemberFormValues, allowDuplicate = false) {
    if (member) {
      const body = toUpdateRequest(values, member);
      if (body) {
        await updateMember(member.id, body);
      }
    } else {
      await createMember(toCreateRequest(values, allowDuplicate));
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.members });
    toast.add({ title: member ? "Member updated." : "Member added.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{member ? `Edit ${member.fullName}` : "Add member"}</DialogTitle>
          <DialogDescription>
            {member ? "Name, contact, and notes. The membership is unchanged." : "A member has no login."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <MemberForm
            key={member?.id ?? "new"}
            mode={member ? "edit" : "create"}
            defaultValues={member ? toFormValues(member) : EMPTY_MEMBER_FORM}
            onSave={save}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
