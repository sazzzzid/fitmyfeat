"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  EMPTY_MEMBER_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type MemberFormValues,
} from "@/features/members/schemas/member-form-schema";
import { memberCreateForm, memberUpdateForm } from "@/features/members/components/members/member-image";
import { MemberForm } from "@/features/members/components/members/member-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createMember, updateMember } from "@/features/members/api/members.fetchers";
import { memberKeys } from "@/features/members/api/members.keys";
import type { Member } from "@/features/members/types/member";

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
    await queryClient.invalidateQueries({ queryKey: memberKeys.members });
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
