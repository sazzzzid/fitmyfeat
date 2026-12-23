import type { StaffProfilePatch } from "@/features/staff/types/staff";

export const STAFF_INVALID = "Staff values are not valid";

export function profilePatch(
  current: { phone: string | null; bio: string | null },
  draft: { phone: string; bio: string },
): StaffProfilePatch | { error: string } {
  const body: StaffProfilePatch = {};
  const phone = changedText(draft.phone, current.phone, 40);
  const bio = changedText(draft.bio, current.bio, 500);
  if (phone === "invalid" || bio === "invalid") {
    return { error: STAFF_INVALID };
  }
  if (phone !== "same") {
    body.phone = phone;
  }
  if (bio !== "same") {
    body.bio = bio;
  }
  if (body.phone === undefined && body.bio === undefined) {
    return { error: STAFF_INVALID };
  }
  return body;
}

function changedText(draft: string, current: string | null, max: number): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) {
    return "same";
  }
  if (draft.length === 0) {
    return null;
  }
  if (draft.length > max || !/\S/.test(draft)) {
    return "invalid";
  }
  return draft;
}
