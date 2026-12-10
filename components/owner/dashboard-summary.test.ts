import { describe, expect, it } from "vitest";
import {
  expiringRows,
  expiryLabel,
  firstName,
  greeting,
  localMonthKey,
  membershipDistribution,
  monthlyMembershipActivity,
  newMembersThisMonth,
  percentChange,
  recentActivity,
} from "@/components/owner/dashboard-summary";
import { formatDate } from "@/lib/format";
import type { GymIncome } from "@/types/finance";
import type { Member } from "@/types/member";

function member(id: string, overrides: Partial<Member> = {}, plan: string | null = "Basic", end = "2026-11-25T10:00:00.000Z"): Member {
  return {
    id,
    memberCode: "0001",
    fullName: `Member ${id}`,
    contact: "9999999999",
    gender: null,
    notes: null,
    leftAt: null,
    createdAt: "2026-11-10T10:00:00.000Z",
    accountStatus: "active",
    tags: [],
    branchId: null,
    imageValue: null,
    membership: plan
      ? {
          id: `m-${id}`,
          status: "active",
          productId: "p",
          productName: plan,
          price: 1000,
          durationDays: 30,
          currentPeriodStart: "2026-11-01T00:00:00.000Z",
          currentPeriodEnd: end,
          frozenAt: null,
        }
      : null,
    ...overrides,
  };
}

function payment(id: string, action: GymIncome["action"], paidOn: string, createdAt: string): GymIncome {
  return {
    id,
    memberId: "1",
    memberName: "Asha Rao",
    productName: "Pro",
    action,
    listPricePaise: 1000,
    amountReceivedPaise: 1000,
    paidOn,
    method: "cash",
    createdAt,
  };
}

const now = new Date(2026, 10, 22, 9, 30, 0);

describe("greeting and name", () => {
  it("picks the greeting from the local hour", () => {
    expect(greeting(new Date(2026, 10, 22, 8))).toBe("Good morning");
    expect(greeting(new Date(2026, 10, 22, 12))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 10, 22, 17))).toBe("Good evening");
  });

  it("uses the first word of the display name", () => {
    expect(firstName("Sazid Khan")).toBe("Sazid");
    expect(firstName("  Sazid  ")).toBe("Sazid");
    expect(firstName("")).toBeNull();
    expect(firstName(undefined)).toBeNull();
  });
});

describe("newMembersThisMonth", () => {
  it("counts only members created in the current month", () => {
    const list = [
      member("1"),
      member("2", { createdAt: new Date(2026, 10, 1, 0, 5).toISOString() }),
      member("3", { createdAt: new Date(2026, 9, 31, 23, 55).toISOString() }),
    ];
    expect(localMonthKey(now)).toBe("2026-11");
    expect(newMembersThisMonth(list, now)).toBe(2);
  });
});

describe("membershipDistribution", () => {
  it("groups by product, largest first, and skips members with no membership", () => {
    const list = [member("1", {}, "Basic"), member("2", {}, "Pro"), member("3", {}, "Pro"), member("4", {}, null)];
    expect(membershipDistribution(list)).toEqual([
      { name: "Pro", count: 2 },
      { name: "Basic", count: 1 },
    ]);
  });

  it("breaks a tie by name", () => {
    expect(membershipDistribution([member("1", {}, "Pro"), member("2", {}, "Basic")])).toEqual([
      { name: "Basic", count: 1 },
      { name: "Pro", count: 1 },
    ]);
  });
});

describe("monthlyMembershipActivity", () => {
  it("counts assigns and renewals paid this month, and ignores switches and other months", () => {
    const list = [
      payment("a", "assign", "2026-11-03", "2026-11-03T10:00:00.000Z"),
      payment("b", "renew", "2026-11-20", "2026-11-20T10:00:00.000Z"),
      payment("c", "renew", "2026-11-21", "2026-11-21T10:00:00.000Z"),
      payment("d", "switch", "2026-11-21", "2026-11-21T11:00:00.000Z"),
      payment("e", "renew", "2026-10-30", "2026-10-30T10:00:00.000Z"),
    ];
    expect(monthlyMembershipActivity(list, now)).toEqual({ newMemberships: 1, renewals: 2 });
  });
});

describe("expiringRows and expiryLabel", () => {
  it("sorts by end date and applies the limit", () => {
    const list = [
      member("1", {}, "Basic", "2026-11-27T10:00:00.000Z"),
      member("2", {}, "Pro", "2026-11-23T10:00:00.000Z"),
      member("3", {}, "Max", "2026-11-25T10:00:00.000Z"),
      member("4", {}, null),
    ];
    expect(expiringRows(list, 2).map((row) => row.id)).toEqual(["2", "3"]);
  });

  it("labels today and tomorrow, then shows the date", () => {
    expect(expiryLabel(new Date(2026, 10, 22, 23, 0).toISOString(), now)).toBe("Today");
    expect(expiryLabel(new Date(2026, 10, 23, 1, 0).toISOString(), now)).toBe("Tomorrow");
    const later = new Date(2026, 10, 27, 12, 0).toISOString();
    expect(expiryLabel(later, now)).toBe(formatDate(later));
  });
});

describe("recentActivity", () => {
  it("merges sign-ups and payments, newest first, within the limit", () => {
    const events = recentActivity(
      [member("1", { createdAt: "2026-11-21T08:00:00.000Z" })],
      [
        payment("a", "assign", "2026-11-22", "2026-11-22T08:00:00.000Z"),
        payment("b", "renew", "2026-11-20", "2026-11-20T08:00:00.000Z"),
        payment("c", "switch", "2026-11-19", "2026-11-19T08:00:00.000Z"),
      ],
      3,
    );
    expect(events.map((event) => event.text)).toEqual([
      "Asha Rao joined Pro membership",
      "New member registered: Member 1",
      "Asha Rao renewed Pro membership",
    ]);
  });

  it("includes no payment amount", () => {
    const [event] = recentActivity([], [payment("a", "assign", "2026-11-22", "2026-11-22T08:00:00.000Z")], 1);
    expect(event?.text).not.toMatch(/₹|\d{3,}/);
  });
});

describe("percentChange", () => {
  it("rounds the change against the earlier amount", () => {
    expect(percentChange(42500, 37946)).toBe(12);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(100, 100)).toBe(0);
  });

  it("has no comparison when the earlier amount is zero", () => {
    expect(percentChange(100, 0)).toBeNull();
  });
});
