import { describe, expect, it } from "vitest";
import {
  isDuplicateContactError,
  memberFormSchema,
  toCreateRequest,
  toUpdateRequest,
  type MemberFormValues,
} from "@/components/owner/member-form-schema";
import { ApiError } from "@/lib/api/client";
import type { Member } from "@/types/member";

const valid: MemberFormValues = { fullName: "Asha Rao", contact: "555-0100", notes: "", tags: [] };

function member(overrides: Partial<Member> = {}): Member {
  return {
    id: "member-1",
    fullName: "Asha Rao",
    contact: "555-0100",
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
    ["contact", ""],
    ["contact", "\n"],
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
    });
    expect(result.success).toBe(true);
  });

  it("rejects notes over 1000 characters", () => {
    expect(memberFormSchema.safeParse({ ...valid, notes: "n".repeat(1001) }).success).toBe(false);
  });
});

describe("toCreateRequest", () => {
  it("sends null notes when the textarea is empty", () => {
    expect(toCreateRequest(valid)).toEqual({ fullName: "Asha Rao", contact: "555-0100", notes: null });
  });

  it("keeps notes exactly, including surrounding whitespace", () => {
    expect(toCreateRequest({ ...valid, notes: "  mornings  " }).notes).toBe("  mornings  ");
  });

  it("omits allowDuplicateContact unless the owner confirms", () => {
    expect(toCreateRequest(valid)).not.toHaveProperty("allowDuplicateContact");
    expect(toCreateRequest(valid, true)).toEqual({
      fullName: "Asha Rao",
      contact: "555-0100",
      notes: null,
      allowDuplicateContact: true,
    });
  });
});

describe("toUpdateRequest", () => {
  it("returns null when nothing changed", () => {
    expect(toUpdateRequest(valid, member())).toBeNull();
  });

  it("sends only the changed field", () => {
    expect(toUpdateRequest({ ...valid, contact: "555-0199" }, member())).toEqual({ contact: "555-0199" });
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
