import { describe, expect, it } from "vitest";
import { membershipActions } from "@/features/members/components/memberships/membership-actions";

describe("unfreeze after leaving", () => {
  it("is not offered to a member who left while frozen", () => {
    expect(membershipActions({ leftAt: "2026-12-01T05:00:00.000Z", membership: { status: "frozen" } })).toEqual(["restore"]);
  });

  it("is not offered after restore, because leaving ended the freeze", () => {
    // After restore the API returns the membership as it is once the freeze ended.
    const actions = membershipActions({ leftAt: null, membership: { status: "active" } });
    expect(actions).not.toContain("unfreeze");
    expect(actions).toContain("freeze");
  });

  it("is still offered to a frozen member who never left", () => {
    expect(membershipActions({ leftAt: null, membership: { status: "frozen" } })).toContain("unfreeze");
  });
});
