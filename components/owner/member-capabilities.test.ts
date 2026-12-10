import { describe, expect, it } from "vitest";
import { memberCapabilities, visibleMembershipActions } from "@/components/owner/member-capabilities";
import { PERMISSIONS } from "@/constants/permissions";
import type { CurrentUser, StaffSession } from "@/types/auth";

function user(permissions: CurrentUser["permissions"], staff?: StaffSession): CurrentUser {
  return { id: "user-1", email: "user@example.com", role: "Gym_Owner", permissions, ...(staff ? { staff } : {}) };
}

function session(flags: Pick<StaffSession, "view" | "create" | "manage">): StaffSession {
  return { gymId: "gym-1", title: "trainer", template: "Staff", disabled: false, ...flags };
}

describe("memberCapabilities", () => {
  it("gives an owner with manage_members every capability", () => {
    expect(memberCapabilities(user([PERMISSIONS.MANAGE_MEMBERS]))).toEqual({
      view: true,
      create: true,
      manage: true,
    });
  });

  it("uses the named screen permission instead of a shared one", () => {
    expect(memberCapabilities(user([PERMISSIONS.ATTENDANCE]), PERMISSIONS.ATTENDANCE)).toEqual({
      view: true,
      create: true,
      manage: true,
    });
    expect(memberCapabilities(user([PERMISSIONS.ATTENDANCE]))).toEqual({ view: false, create: false, manage: false });
    expect(
      memberCapabilities(user([], session({ view: true, create: false, manage: false })), PERMISSIONS.ATTENDANCE),
    ).toEqual({ view: true, create: false, manage: false });
  });

  it("gives an owner without manage_members nothing", () => {
    expect(memberCapabilities(user([]))).toEqual({ view: false, create: false, manage: false });
  });

  it("gives a disabled staff account no member actions", () => {
    expect(memberCapabilities(user([PERMISSIONS.MANAGE_MEMBERS], { ...session({ view: true, create: true, manage: true }), disabled: true }))).toEqual({
      view: false,
      create: false,
      manage: false,
    });
  });

  it("copies staff flags independently", () => {
    expect(memberCapabilities(user([PERMISSIONS.MANAGE_MEMBERS], session({ view: false, create: true, manage: false })))).toEqual({
      view: false,
      create: true,
      manage: false,
    });
  });
});

describe("visibleMembershipActions", () => {
  it("drops assign without create and renew without manage", () => {
    expect(visibleMembershipActions(["assign", "renew"], { view: true, create: false, manage: false })).toEqual([]);
    expect(visibleMembershipActions(["renew", "switch", "freeze", "leave"], { view: true, create: false, manage: false })).toEqual([]);
  });

  it("keeps assign and drops leave for create-only staff", () => {
    expect(visibleMembershipActions(["assign", "leave"], { view: false, create: true, manage: false })).toEqual(["assign"]);
  });
});
