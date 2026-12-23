import { describe, expect, it } from "vitest";
import { barShare, sortOutstanding } from "@/features/gym-finance/components/ledger-view";
import type { OutstandingMember } from "@/features/gym-finance/types/finance";

const members: OutstandingMember[] = [
  { memberId: "a", fullName: "Meera Shah", unpaidAmount: 150000, productName: "Monthly", dueOn: "2026-11-01", membershipStatus: "active" },
  { memberId: "b", fullName: "Asha Rao", unpaidAmount: 40000, productName: null, dueOn: null, membershipStatus: "none" },
];

describe("sortOutstanding", () => {
  it("sorts the largest unpaid amount first, then name", () => {
    expect(sortOutstanding(members, "unpaid").map((member) => member.memberId)).toEqual(["a", "b"]);
    expect(sortOutstanding(members, "name").map((member) => member.memberId)).toEqual(["b", "a"]);
  });
});

describe("barShare", () => {
  it("keeps a small amount visible and hides a zero", () => {
    expect(barShare(1, 100)).toBe(8);
    expect(barShare(0, 100)).toBe(0);
    expect(barShare(100, 100)).toBe(100);
  });
});
