import type { MemberImportRow } from "@/types/member";
import { isMemberGender } from "@/components/owner/member-gender";
import { cleanFullName, cleanText } from "@/components/owner/member-text";

export const MEMBER_VALUES_INVALID = "Member values are not valid";
const TAG = /^[\w .,&-]{1,40}$/;
const TEXT = /[^ \t\r\n]/;

export interface ImportDraftRow {
  fullName: string;
  contact: string;
  gender: string;
  notes: string;
  tag: string;
}

export function noteBody(body: string): string | { error: string } {
  if (body.length < 1 || body.length > 1000) {
    return { error: MEMBER_VALUES_INVALID };
  }
  return body;
}

export function documentFileError(file: Pick<File, "type" | "size">): string | null {
  const types = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
  if (!types.includes(file.type) || file.size < 1 || file.size > 2_000_000) {
    return "Member document must be a file";
  }
  return null;
}

export function importBody(
  rows: ImportDraftRow[],
  allowDuplicateContact: boolean,
): { members: MemberImportRow[]; allowDuplicateContact?: boolean } | { error: string } {
  // Cleaned the same way as add and edit, before the checks. A row of only spaces counts as empty.
  const filled = rows.map(cleanImportRow).filter(
    (row) =>
      row.fullName.length > 0 ||
      row.contact.length > 0 ||
      row.gender.length > 0 ||
      row.notes.length > 0 ||
      row.tag.length > 0,
  );
  if (filled.length < 1 || filled.length > 100) {
    return { error: MEMBER_VALUES_INVALID };
  }
  const members: MemberImportRow[] = [];
  for (const row of filled) {
    if (!isText(row.fullName, 100) || !isText(row.contact, 254) || !isMemberGender(row.gender)) {
      return { error: MEMBER_VALUES_INVALID };
    }
    const member: MemberImportRow = { fullName: row.fullName, contact: row.contact, gender: row.gender };
    if (row.notes.length > 0) {
      if (!isText(row.notes, 1000)) {
        return { error: MEMBER_VALUES_INVALID };
      }
      member.notes = row.notes;
    }
    if (row.tag.length > 0) {
      if (!isTag(row.tag)) {
        return { error: MEMBER_VALUES_INVALID };
      }
      member.tags = [row.tag];
    }
    members.push(member);
  }
  return allowDuplicateContact ? { members, allowDuplicateContact: true } : { members };
}

function cleanImportRow(row: ImportDraftRow): ImportDraftRow {
  return {
    fullName: cleanFullName(row.fullName),
    contact: cleanText(row.contact),
    gender: row.gender,
    notes: cleanText(row.notes),
    tag: cleanText(row.tag),
  };
}

export function isTag(value: string): boolean {
  return TAG.test(value) && TEXT.test(value);
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && TEXT.test(value);
}
