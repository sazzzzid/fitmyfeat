import { describe, expect, it } from "vitest";
import { profilePatch, STAFF_INVALID } from "@/features/staff/components/owner/staff-management-form";

describe("staff management form", () => {
  it("sends a cleared phone and a new bio", () => {
    expect(profilePatch({ phone: "555", bio: null }, { phone: "", bio: "Morning coach" })).toEqual({
      phone: null,
      bio: "Morning coach",
    });
  });

  it("rejects a blank profile save and a whitespace bio", () => {
    expect(profilePatch({ phone: null, bio: null }, { phone: "", bio: "" })).toEqual({ error: STAFF_INVALID });
    expect(profilePatch({ phone: null, bio: null }, { phone: "", bio: "   " })).toEqual({ error: STAFF_INVALID });
  });
});
