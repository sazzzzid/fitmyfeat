import { MEMBER_GENDERS, type MemberGender } from "@/features/members/types/member";

/** Labels for the three stored values. The request still sends the lowercase value. */
export const GENDER_CHOICES = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const satisfies readonly { value: MemberGender; label: string }[];

export function isMemberGender(value: string): value is MemberGender {
  return (MEMBER_GENDERS as readonly string[]).includes(value);
}

/** `null` is a member created before gender was stored. */
export function genderLabel(gender: MemberGender | null): string {
  if (gender === "male") {
    return "Male";
  }
  if (gender === "female") {
    return "Female";
  }
  if (gender === "other") {
    return "Other";
  }
  return "Unset";
}
