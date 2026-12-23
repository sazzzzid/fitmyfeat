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
} from "@/features/owner-dashboard/components/dashboard-summary";
import { formatPlanEnd } from "@/lib/format";
import type { GymIncome } from "@/features/gym-finance";
import type { Member } from "@/features/members";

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
    listPrice: 1000,
    amountReceived: 1000,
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

  it("counts India calendar days to the 23:59:59.999 IST end, then shows the India date", () => {
    // 10:00 IST on 22 Nov.
    const morning = new Date("2026-11-22T04:30:00.000Z");
    expect(expiryLabel("2026-11-22T18:29:59.999Z", morning)).toBe("Today");
    expect(expiryLabel("2026-11-23T18:29:59.999Z", morning)).toBe("Tomorrow");
    expect(expiryLabel("2026-11-27T18:29:59.999Z", morning)).toBe(formatPlanEnd("2026-11-27T18:29:59.999Z"));
    expect(formatPlanEnd("2026-11-27T18:29:59.999Z")).toMatch(/27/);
    // 23:59 IST on 22 Nov is still the same India day, even though it is 18:29 UTC.
    expect(expiryLabel("2026-11-22T18:29:59.999Z", new Date("2026-11-22T18:29:00.000Z"))).toBe("Today");
    // 00:30 IST on 23 Nov, which is still 22 Nov in UTC: a plan ending on 23 Nov is "Today".
    expect(expiryLabel("2026-11-23T18:29:59.999Z", new Date("2026-11-22T19:00:00.000Z"))).toBe("Today");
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
