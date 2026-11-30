import { z } from "zod";
import { isStatus } from "@/lib/api/client";
import type { CreateMemberRequest, Member, UpdateMemberRequest } from "@/types/member";

/** Mirrors the backend member rules. The backend stays authoritative. */
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;

const requiredText = (label: string, max: number) =>
  z
    .string()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .regex(NOT_ONLY_WHITESPACE, `${label} is required`);

const TAG = /^[\w .,&-]{1,40}$/;

export const memberFormSchema = z.object({
  // Stored exactly as submitted, so values are not trimmed.
  fullName: requiredText("Full name", 100),
  contact: requiredText("Contact", 254),
  notes: z.string().max(1000, "Notes must be 1000 characters or fewer"),
  tags: z
    .array(z.string().regex(TAG, "Member values are not valid").regex(NOT_ONLY_WHITESPACE, "Member values are not valid"))
    .max(10, "Member values are not valid"),
});

export type MemberFormValues = z.infer<typeof memberFormSchema>;

export const EMPTY_MEMBER_FORM: MemberFormValues = { fullName: "", contact: "", notes: "", tags: [] };

export function toFormValues(member: Member): MemberFormValues {
  return {
    fullName: member.fullName,
    contact: member.contact,
    notes: member.notes ?? "",
    tags: member.tags ?? [],
  };
}

/** An empty notes field stores no notes. The duplicate flag is sent only after the owner confirms. */
export function toCreateRequest(values: MemberFormValues, allowDuplicate = false): CreateMemberRequest {
  return {
    fullName: values.fullName,
    contact: values.contact,
    notes: values.notes.length > 0 ? values.notes : null,
    ...(values.tags.length > 0 ? { tags: values.tags } : {}),
    ...(allowDuplicate ? { allowDuplicateContact: true } : {}),
  };
}

/**
 * Sends only the fields that changed. Clearing the textarea sends `null`, which is the only way to
 * remove notes the backend already stored. Returns null when nothing changed, so no request is sent.
 */
export function toUpdateRequest(values: MemberFormValues, member: Member): UpdateMemberRequest | null {
  const body: UpdateMemberRequest = {};
  if (values.fullName !== member.fullName) {
    body.fullName = values.fullName;
  }
  if (values.contact !== member.contact) {
    body.contact = values.contact;
  }
  const notes = values.notes.length > 0 ? values.notes : null;
  if (notes !== member.notes) {
    body.notes = notes;
  }
  const currentTags = member.tags ?? [];
  if (values.tags.length !== currentTags.length || values.tags.some((tag, index) => tag !== currentTags[index])) {
    body.tags = values.tags;
  }
  return Object.keys(body).length > 0 ? body : null;
}

/** Create-only. The backend message is `Contact is already used by <name>`, including a member who has left. */
export function isDuplicateContactError(error: unknown): boolean {
  return isStatus(error, 409) && error instanceof Error && error.message.startsWith("Contact is already used by ");
}
