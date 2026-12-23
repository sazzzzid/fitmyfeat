import { describe, expect, it } from "vitest";
import {
  matchingVariant,
  reservationDecisions,
  reservingMembers,
  showsInOpenList,
  stockCovers,
} from "@/features/marketplace/reservations/lib/reservation-flow";
import type { Member } from "@/features/members";

function member(overrides: Partial<Member> = {}): Member {
  return {
    id: "member-1",
    memberCode: "0001",
    fullName: "Asha",
    contact: "9876543210",
    gender: null,
    notes: null,
    leftAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    accountStatus: "active",
    tags: [],
    branchId: null,
    imageValue: null,
    membership: null,
    ...overrides,
  };
}

describe("product reservations", () => {
  it("offers only active members who have not left", () => {
    const members = [
      member(),
      member({ id: "left", leftAt: "2026-02-01T00:00:00.000Z" }),
      member({ id: "off", accountStatus: "inactive" }),
      member({ id: "held", accountStatus: "suspended" }),
    ];
    expect(reservingMembers(members).map((item) => item.id)).toEqual(["member-1"]);
  });

  it("matches a product variant and omits one when the product has none", () => {
    expect(matchingVariant([], "")).toBeNull();
    expect(matchingVariant([{ name: "Size", value: "M" }], "Size:M")).toEqual({ name: "Size", value: "M" });
    expect(matchingVariant([{ name: "Size", value: "M" }], "")).toEqual({ error: "Choose a variant." });
  });

  it("chooses owner actions from the stored status", () => {
    expect(reservationDecisions("awaiting_payment")).toEqual(["cancel"]);
    expect(reservationDecisions("payment_under_review")).toEqual(["cancel"]);
    expect(reservationDecisions("payment_mismatch")).toEqual(["cancel"]);
    expect(reservationDecisions("payment_verified")).toEqual(["ready", "cancel"]);
    expect(reservationDecisions("ready_for_pickup")).toEqual(["cancel"]);
    expect(reservationDecisions("paid")).toEqual(["cancel"]);
    expect(reservationDecisions("reconciliation_required")).toEqual(["cancel"]);
    expect(reservationDecisions("picked_up")).toEqual([]);
    expect(reservationDecisions("expired")).toEqual([]);
    expect(showsInOpenList("cancelled")).toBe(false);
    expect(showsInOpenList("awaiting_payment")).toBe(true);
    expect(showsInOpenList("payment_mismatch")).toBe(true);
  });

  it("does not treat stock on hand as available stock", () => {
    expect(stockCovers(2, 2)).toBe(true);
    expect(stockCovers(1, 2)).toBe(false);
    expect(stockCovers(undefined, 1)).toBe(false);
  });
});
