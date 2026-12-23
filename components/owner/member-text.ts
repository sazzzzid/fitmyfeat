/**
 * The one cleanup for member text, used by add, edit, and import before validation.
 * Letter case is kept, and phone numbers are not reformatted.
 */

/** Trims both ends and turns each run of inner whitespace into one space. */
export function cleanFullName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Contact, notes, and a single tag: both ends trimmed, nothing else changed. */
export function cleanText(value: string): string {
  return value.trim();
}

/** Each tag trimmed. Empty tags and exact duplicates are dropped, and the first order is kept. */
export function cleanTags(tags: readonly string[]): string[] {
  const kept: string[] = [];
  for (const tag of tags) {
    const value = cleanText(tag);
    if (value.length > 0 && !kept.includes(value)) {
      kept.push(value);
    }
  }
  return kept;
}

/** Notes that are empty or only whitespace count as no notes. */
export function cleanNotes(value: string | null | undefined): string | null {
  const notes = cleanText(value ?? "");
  return notes.length > 0 ? notes : null;
}

export interface MemberText {
  fullName: string;
  contact: string;
  notes: string;
  tags: string[];
}

/** Cleans every text field of the member form. Other fields are copied unchanged. */
export function cleanMemberText<T extends MemberText>(values: T): T {
  return {
    ...values,
    fullName: cleanFullName(values.fullName),
    contact: cleanText(values.contact),
    notes: cleanText(values.notes),
    tags: cleanTags(values.tags),
  };
}
