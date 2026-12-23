import { describe, expect, it } from "vitest";
import { hasOwnerProfileValue, ownerProfileIsCreated } from "@/features/gym-setup/components/owner-profile-lock";

describe("ownerProfileIsCreated", () => {
  it("stays open before anything is saved", () => {
    expect(ownerProfileIsCreated(null)).toBe(false);
    expect(ownerProfileIsCreated(undefined)).toBe(false);
    expect(ownerProfileIsCreated({ displayName: "", contact: "" })).toBe(false);
  });

  it("stays open for whitespace and for a half-filled profile", () => {
    expect(hasOwnerProfileValue("   \t")).toBe(false);
    expect(hasOwnerProfileValue("\n")).toBe(false);
    expect(ownerProfileIsCreated({ displayName: "   ", contact: "   " })).toBe(false);
    expect(ownerProfileIsCreated({ displayName: "Ada", contact: "" })).toBe(false);
    expect(ownerProfileIsCreated({ displayName: "", contact: "555" })).toBe(false);
    expect(ownerProfileIsCreated({ displayName: "Ada", contact: " \t" })).toBe(false);
  });

  it("locks once both saved values contain a real character, including surrounding spaces", () => {
    expect(ownerProfileIsCreated({ displayName: "Ada", contact: "555" })).toBe(true);
    expect(ownerProfileIsCreated({ displayName: " Ada ", contact: " 555 " })).toBe(true);
    expect(ownerProfileIsCreated({ displayName: "A", contact: "0" })).toBe(true);
  });
});
