"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import {
  EMPTY_MEMBER_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type MemberFormValues,
} from "@/components/owner/member-form-schema";
import { PhotoNotUploadedError, memberCreateForm, memberUpdateForm } from "@/components/owner/member-image";
import { MemberForm } from "@/components/owner/member-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api/client";
import { createMember, updateMember } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import type { Member, UpdateMemberRequest } from "@/types/member";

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
  /** Blocks a second save while one is running, so a double click cannot send twice. */
  const running = useRef(false);
  /** Text already stored in this dialog. A save after a failed photo compares against it, so it sends only the photo. */
  const stored = useRef<UpdateMemberRequest>({});

  function changeOpen(next: boolean) {
    if (!next) {
      stored.current = {};
    }
    onOpenChange(next);
  }

  async function save(values: MemberFormValues, allowDuplicate: boolean, image: File | null) {
    if (running.current) {
      return;
    }
    running.current = true;
    try {
      await saveMember(values, allowDuplicate, image);
    } finally {
      running.current = false;
    }
  }

  async function saveEdit(current: Member, values: MemberFormValues, image: File | null) {
    const body = toUpdateRequest(values, { ...current, ...stored.current });
    if (!image) {
      if (body) {
        await updateMember(current.id, body);
      }
      return;
    }
    if (!body || body.notes !== null) {
      await updateMember(current.id, memberUpdateForm(body ?? {}, image));
      return;
    }
    // `notes: null` cannot be a form field. The text goes first as JSON, and a failure stops here.
    await updateMember(current.id, body);
    stored.current = { ...stored.current, ...body };
    await queryClient.invalidateQueries({ queryKey: queryKeys.members });
    try {
      await updateMember(current.id, memberUpdateForm({}, image));
    } catch (photoError) {
      throw new PhotoNotUploadedError(photoError instanceof ApiError ? photoError.message : null);
    }
  }

  async function saveMember(values: MemberFormValues, allowDuplicate: boolean, image: File | null) {
    if (member) {
      await saveEdit(member, values, image);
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
    changeOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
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
            onCancel={() => changeOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
