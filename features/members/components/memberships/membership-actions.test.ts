import { describe, expect, it } from "vitest";
import { isPlanActionBlocked, membershipActions, type MembershipActionMember } from "@/features/members/components/memberships/membership-actions";
import { MEMBERSHIP_STATUS, type Membership } from "@/features/members/types/member";

function row(
  status: Membership["status"] | null,
  leftAt: string | null = null,
): MembershipActionMember {
  return { leftAt, membership: status ? { status } : null };
}

describe("membershipActions", () => {
  it("offers assign and leave when the member has no membership", () => {
    expect(membershipActions(row(null))).toEqual(["assign", "leave"]);
  });

  it("offers renew, switch, freeze, and leave for an active membership", () => {
    expect(membershipActions(row(MEMBERSHIP_STATUS.ACTIVE))).toEqual(["renew", "switch", "freeze", "leave"]);
  });

  it("offers the same actions for a membership expiring within 7 days", () => {
    expect(membershipActions(row(MEMBERSHIP_STATUS.EXPIRING_SOON))).toEqual(["renew", "switch", "freeze", "leave"]);
  });

  it("offers switch, unfreeze, and leave for a frozen membership, and not renew", () => {
    expect(membershipActions(row(MEMBERSHIP_STATUS.FROZEN))).toEqual(["switch", "unfreeze", "leave"]);
  });

  it("offers renew, switch, and leave for an expired membership, and not freeze", () => {
    expect(membershipActions(row(MEMBERSHIP_STATUS.EXPIRED))).toEqual(["renew", "switch", "leave"]);
  });

  it("offers restore only when the member has left", () => {
    const leftAt = "2026-11-22T10:00:00.000Z";
    expect(membershipActions(row(MEMBERSHIP_STATUS.ACTIVE, leftAt))).toEqual(["restore"]);
    expect(membershipActions(row(null, leftAt))).toEqual(["restore"]);
  });

  it("never offers assign once a membership exists", () => {
    for (const status of Object.values(MEMBERSHIP_STATUS)) {
      expect(membershipActions(row(status))).not.toContain("assign");
    }
  });

  it("never offers leave and restore together", () => {
    expect(membershipActions(row(null))).not.toContain("restore");
    expect(membershipActions(row(null, "2026-11-22T10:00:00.000Z"))).not.toContain("leave");
  });

  it("never offers switch without a membership", () => {
    expect(membershipActions(row(null))).not.toContain("switch");
  });
});

describe("isPlanActionBlocked", () => {
  const blocked = ["assign", "renew", "switch", "upgrade", "downgrade", "extend", "unfreeze"];
  const allowed = ["freeze", "edit", "leave", "restore", "cancel", "activate"];

  it("blocks the seven plan-time actions for a suspended member", () => {
    for (const action of blocked) {
      expect(isPlanActionBlocked("suspended", action)).toBe(true);
    }
  });

  it("keeps freeze, edit, leave, cancellation and activate for a suspended member", () => {
    for (const action of allowed) {
      expect(isPlanActionBlocked("suspended", action)).toBe(false);
    }
  });

  it("does not block an active or inactive member", () => {
    for (const action of blocked) {
      expect(isPlanActionBlocked("active", action)).toBe(false);
      expect(isPlanActionBlocked("inactive", action)).toBe(false);
      expect(isPlanActionBlocked(undefined, action)).toBe(false);
    }
  });
});

