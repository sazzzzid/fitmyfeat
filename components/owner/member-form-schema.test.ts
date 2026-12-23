import { describe, expect, it } from "vitest";
import {
  createMemberFormSchema,
  isDuplicateContactError,
  memberFormSchema,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type MemberFormValues,
} from "@/components/owner/member-form-schema";
import { ApiError } from "@/lib/api/client";
import type { Member } from "@/types/member";

const valid: MemberFormValues = { fullName: "Asha Rao", contact: "555-0100", notes: "", tags: [], gender: "" };
const created: MemberFormValues = { ...valid, gender: "female" };

function member(overrides: Partial<Member> = {}): Member {
  return {
    id: "member-1",
    memberCode: "0001",
    fullName: "Asha Rao",
    contact: "555-0100",
    gender: null,
    notes: null,
    createdAt: "2026-11-22T10:00:00.000Z",
    leftAt: null,
    accountStatus: "active",
    tags: [],
    branchId: null,
    imageValue: null,
    membership: null,
    ...overrides,
  };
}

describe("memberFormSchema", () => {
  it("accepts a member with no notes", () => {
    expect(memberFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["fullName", ""],
    ["fullName", "   \t"],
    ["fullName", "a".repeat(101)],
    ["contact", "c".repeat(255)],
  ])("rejects %s %j", (field, value) => {
    expect(memberFormSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });

  it("accepts the longest allowed name, contact, and notes", () => {
    const result = memberFormSchema.safeParse({
      fullName: ` ${"a".repeat(99)}`,
      contact: "c".repeat(254),
      notes: "n".repeat(1000),
      tags: [],
      gender: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects notes over 1000 characters", () => {
    expect(memberFormSchema.safeParse({ ...valid, notes: "n".repeat(1001) }).success).toBe(false);
  });

  it("allows an edit to leave contact blank and rejects the display hyphen", () => {
    expect(memberFormSchema.safeParse({ ...valid, contact: "" }).success).toBe(true);
    // Only whitespace cleans to blank: allowed on edit, where blank is not sent, and required on create.
    expect(memberFormSchema.safeParse({ ...valid, contact: "\n" }).success).toBe(true);
    expect(createMemberFormSchema.safeParse({ ...created, contact: " \n" }).success).toBe(false);
    expect(memberFormSchema.safeParse({ ...valid, contact: "-" }).success).toBe(false);
    expect(createMemberFormSchema.safeParse({ ...created, contact: "" }).success).toBe(false);
    expect(createMemberFormSchema.safeParse({ ...created, contact: "-" }).success).toBe(false);
  });

  it("allows an edit to leave gender unset and rejects any other value", () => {
    expect(memberFormSchema.safeParse(valid).success).toBe(true);
    expect(memberFormSchema.safeParse({ ...valid, gender: "male" }).success).toBe(true);
    expect(memberFormSchema.safeParse({ ...valid, gender: "Male" }).success).toBe(false);
    expect(memberFormSchema.safeParse({ ...valid, gender: "F" }).success).toBe(false);
  });
});

describe("createMemberFormSchema", () => {
  it("requires one of the three lowercase genders and does not accept a label or abbreviation", () => {
    expect(createMemberFormSchema.safeParse(created).success).toBe(true);
    expect(createMemberFormSchema.safeParse({ ...created, gender: "male" }).success).toBe(true);
    expect(createMemberFormSchema.safeParse({ ...created, gender: "other" }).success).toBe(true);
    expect(createMemberFormSchema.safeParse(valid).success).toBe(false);
    expect(createMemberFormSchema.safeParse({ ...created, gender: "Female" }).success).toBe(false);
    expect(createMemberFormSchema.safeParse({ ...created, gender: "M" }).success).toBe(false);
  });
});

describe("toCreateRequest", () => {
  it("returns null until a gender is chosen and never invents one", () => {
    expect(toCreateRequest(valid)).toBeNull();
  });

  it("sends the chosen gender and leaves notes out when the textarea is empty", () => {
    expect(toCreateRequest(created)).toEqual({ fullName: "Asha Rao", contact: "555-0100", gender: "female" });
    expect(toCreateRequest({ ...created, notes: "   " })).not.toHaveProperty("notes");
    expect(toCreateRequest(created)).not.toHaveProperty("createdAt");
    expect(toCreateRequest(created)).not.toHaveProperty("joiningDate");
    expect(toCreateRequest(created)).not.toHaveProperty("joinedAt");
  });

  it("trims notes at both ends and keeps the inside", () => {
    expect(toCreateRequest({ ...created, notes: "  mornings,  weekdays  " })?.notes).toBe("mornings,  weekdays");
  });

  it("omits allowDuplicateContact unless the owner confirms", () => {
    expect(toCreateRequest(created)).not.toHaveProperty("allowDuplicateContact");
    expect(toCreateRequest(created, true)).toEqual({
      fullName: "Asha Rao",
      contact: "555-0100",
      gender: "female",
      allowDuplicateContact: true,
    });
  });
});

describe("toUpdateRequest", () => {
  it("returns null when nothing changed, including an unset gender", () => {
    expect(toUpdateRequest(valid, member())).toBeNull();
    expect(toUpdateRequest(valid, member({ gender: "male" }))).toBeNull();
  });

  it("omits a blank contact and never sends the display hyphen or null", () => {
    expect(toUpdateRequest({ ...valid, contact: "" }, member({ contact: null }))).toBeNull();
    expect(toUpdateRequest({ ...valid, contact: "" }, member())).toBeNull();
    expect(toUpdateRequest({ ...valid, fullName: "Bea Shah", contact: "" }, member({ contact: null }))).toEqual({
      fullName: "Bea Shah",
    });
  });

  it("sends a new phone number when one is typed", () => {
    expect(toUpdateRequest({ ...valid, contact: "555-0199" }, member({ contact: null }))).toEqual({ contact: "555-0199" });
  });

  it("sends only the changed field", () => {
    expect(toUpdateRequest({ ...valid, contact: "555-0199" }, member())).toEqual({ contact: "555-0199" });
  });

  it("sends gender only when a new value is chosen", () => {
    expect(toUpdateRequest({ ...valid, gender: "other" }, member())).toEqual({ gender: "other" });
    expect(toUpdateRequest({ ...valid, gender: "female" }, member({ gender: "male" }))).toEqual({ gender: "female" });
    expect(toUpdateRequest({ ...valid, gender: "male" }, member({ gender: "male" }))).toBeNull();
  });

  it("sends null when stored notes are cleared", () => {
    expect(toUpdateRequest(valid, member({ notes: "evenings" }))).toEqual({ notes: null });
  });

  it("sends notes when they are added", () => {
    expect(toUpdateRequest({ ...valid, notes: "evenings" }, member())).toEqual({ notes: "evenings" });
  });

  it("never sends allowDuplicateContact", () => {
    expect(toUpdateRequest({ ...valid, contact: "555-0199" }, member())).not.toHaveProperty("allowDuplicateContact");
  });
});

describe("isDuplicateContactError", () => {
  it("matches only the repeated-contact conflict", () => {
    expect(isDuplicateContactError(new ApiError(409, "Contact is already used by Bea"))).toBe(true);
    expect(isDuplicateContactError(new ApiError(409, "Member limit reached"))).toBe(false);
    expect(isDuplicateContactError(new ApiError(400, "Contact is already used by Bea"))).toBe(false);
    expect(isDuplicateContactError(new Error("Contact is already used by Bea"))).toBe(false);
  });
});

describe("member text cleanup", () => {
  it("sends \"  Rahul   Sharma \" as \"Rahul Sharma\" on add", () => {
    const parsed = createMemberFormSchema.parse({ ...created, fullName: "  Rahul   Sharma " });
    expect(parsed.fullName).toBe("Rahul Sharma");
    expect(toCreateRequest({ ...created, fullName: "  Rahul   Sharma " })?.fullName).toBe("Rahul Sharma");
  });

  it("blocks a name of only spaces with the required message", () => {
    const result = createMemberFormSchema.safeParse({ ...created, fullName: "   " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Full name is required");
  });

  it("trims contact and tags without changing case or the phone format", () => {
    const body = toCreateRequest({ ...created, contact: "  +91 98765-43210 ", tags: [" VIP ", "VIP", "  ", "Morning"] });
    expect(body?.contact).toBe("+91 98765-43210");
    expect(body?.tags).toEqual(["VIP", "Morning"]);
    expect(toCreateRequest({ ...created, fullName: "rAHUL  mehta" })?.fullName).toBe("rAHUL mehta");
  });

  it("sends nothing when an old \" Rahul\" is opened and saved unchanged", () => {
    const stored = member({ fullName: " Rahul", notes: " evenings ", tags: [" VIP"] });
    expect(toUpdateRequest(toFormValues(stored), stored)).toBeNull();
  });

  it("sends the cleaned name on edit, and null when notes that existed are cleared to spaces", () => {
    expect(toUpdateRequest({ ...valid, fullName: " Bea   Shah " }, member())).toEqual({ fullName: "Bea Shah" });
    expect(toUpdateRequest({ ...valid, notes: "   " }, member({ notes: "evenings" }))).toEqual({ notes: null });
    expect(toUpdateRequest({ ...valid, notes: "   " }, member({ notes: "  " }))).toBeNull();
  });
});
