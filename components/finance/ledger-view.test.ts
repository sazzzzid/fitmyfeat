import { describe, expect, it } from "vitest";
import { barShare, sortOutstanding } from "@/components/finance/ledger-view";
import type { OutstandingMember } from "@/types/finance";

const members: OutstandingMember[] = [
  { memberId: "a", fullName: "Meera Shah", unpaidAmount: 150000, productName: "Monthly", dueOn: "2026-11-01", membershipStatus: "active" },
  { memberId: "b", fullName: "Asha Rao", unpaidAmount: 40000, productName: null, dueOn: null, membershipStatus: "none" },
];

function due(memberId: string, fullName: string, unpaidAmount: number, dueOn: string | null): OutstandingMember {
  return { memberId, fullName, unpaidAmount, productName: null, dueOn, membershipStatus: dueOn ? "active" : "none" };
}

const ids = (rows: readonly OutstandingMember[]) => rows.map((member) => member.memberId);

describe("sortOutstanding", () => {
  it("keeps the server order for the default sort", () => {
    const server = [due("x", "Zed", 100, "2026-12-01"), due("y", "Amy", 900, "2026-12-02")];
    expect(ids(sortOutstanding(server, "unpaid"))).toEqual(["x", "y"]);
  });

  it("puts a member with no due date last, even in a name sort", () => {
    expect(ids(sortOutstanding(members, "unpaid"))).toEqual(["a", "b"]);
    expect(ids(sortOutstanding(members, "name"))).toEqual(["a", "b"]);
  });

  it("sorts names without case and keeps null due dates last", () => {
    const rows = [due("1", "bea", 1, "2026-12-01"), due("2", "Asha", 1, "2026-12-01"), due("3", "aaron", 1, null), due("4", "Chen", 1, "2026-11-01")];
    expect(ids(sortOutstanding(rows, "name"))).toEqual(["2", "1", "4", "3"]);
  });

  it("sorts by smallest amount and by due date", () => {
    const rows = [due("1", "A", 300, "2026-12-05"), due("2", "B", 100, null), due("3", "C", 200, "2026-11-30")];
    expect(ids(sortOutstanding(rows, "unpaidAsc"))).toEqual(["3", "1", "2"]);
    expect(ids(sortOutstanding(rows, "due"))).toEqual(["3", "1", "2"]);
  });

  it("removes duplicate members and keeps the first row", () => {
    const rows = [due("1", "A", 300, "2026-12-05"), due("2", "B", 100, "2026-12-01"), due("1", "A again", 999, "2026-12-09")];
    expect(sortOutstanding(rows, "unpaid").map((member) => member.fullName)).toEqual(["A", "B"]);
    expect(ids(sortOutstanding(rows, "name"))).toEqual(["1", "2"]);
  });
});

describe("barShare", () => {
  it("keeps a small amount visible and hides a zero", () => {
    expect(barShare(1, 100)).toBe(8);
    expect(barShare(0, 100)).toBe(0);
    expect(barShare(100, 100)).toBe(100);
  });
});
