import { describe, expect, it } from "vitest";
import { visibleMembershipActions } from "@/features/members/components/members/member-capabilities";

describe("visibleMembershipActions", () => {
  it("drops assign without create and renew without manage", () => {
    expect(visibleMembershipActions(["assign", "renew"], { view: true, create: false, manage: false })).toEqual([]);
    expect(visibleMembershipActions(["renew", "switch", "freeze", "leave"], { view: true, create: false, manage: false })).toEqual([]);
  });

  it("keeps assign and drops leave for create-only staff", () => {
    expect(visibleMembershipActions(["assign", "leave"], { view: false, create: true, manage: false })).toEqual(["assign"]);
  });
});
