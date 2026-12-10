"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  EMPTY_MEMBER_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type MemberFormValues,
} from "@/components/owner/member-form-schema";
import { memberCreateForm, memberUpdateForm } from "@/components/owner/member-image";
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

  async function save(values: MemberFormValues, allowDuplicate: boolean, image: File | null) {
    if (member) {
      const body = toUpdateRequest(values, member);
      if (image) {
        const fields = body ? { ...body } : {};
        const clearNotes = fields.notes === null;
        if (clearNotes) {
          delete fields.notes;
        }
        await updateMember(member.id, memberUpdateForm(fields, image));
        if (clearNotes) {
          await updateMember(member.id, { notes: null });
        }
      } else if (body) {
        await updateMember(member.id, body);
      }
    } else if (image) {
      const body = toCreateRequest(values, allowDuplicate);
      if (!body) {
        return;
      }
      await createMember(memberCreateForm(body, image));
    } else {
      return;
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.members });
    toast.add({ title: member ? "Member updated." : "Member added.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{member ? `Edit ${member.fullName}` : "Add member"}</DialogTitle>
          <DialogDescription>
            {member ? "Name, contact, notes, and photo. The membership is unchanged." : "A member has no login. A photo is required."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <MemberForm
            key={member?.id ?? "new"}
            mode={member ? "edit" : "create"}
            defaultValues={member ? toFormValues(member) : EMPTY_MEMBER_FORM}
            imageValue={member?.imageValue ?? null}
            onSave={save}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
