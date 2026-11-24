import { describe, expect, it } from "vitest";
import {
  activitiesCsv,
  cashflowSeries,
  categoryTotals,
  comparisonRange,
  expenseTrend,
  filterActivities,
  highestCollectionDay,
  methodShares,
  periodChange,
  presetRange,
  toActivities,
  topPlan,
} from "@/components/finance/dashboard-model";
import { financeRangeError } from "@/lib/finance-range";
import type { Expense, GymIncome } from "@/types/finance";

const now = new Date(2026, 10, 23);

function payment(partial: Partial<GymIncome> & Pick<GymIncome, "id" | "paidOn" | "amountReceivedPaise">): GymIncome {
  return {
    memberId: "m1",
    memberName: "Sazid Khan",
    productName: "Basic",
    action: "assign",
    listPricePaise: partial.amountReceivedPaise,
    method: "upi",
    createdAt: `${partial.paidOn}T00:00:00.000Z`,
    ...partial,
  };
}

describe("preset ranges", () => {
  it("uses the current month through today and compares the same dates last month", () => {
    const range = presetRange("month", now);
    expect(range).toEqual({ from: "2026-11-01", to: "2026-11-23" });
    expect(comparisonRange("month", range)).toEqual({ from: "2026-10-01", to: "2026-10-23" });
    expect(financeRangeError(range.from, range.to)).toBeNull();
  });

  it("keeps a 12 month range inside the ledger limit", () => {
    const range = presetRange("1y", now);
    expect(range.to).toBe("2026-11-23");
    expect(financeRangeError(range.from, range.to)).toBeNull();
  });

  it("clamps a month shift that would land past the end of February", () => {
    expect(comparisonRange("month", { from: "2026-03-01", to: "2026-03-31" })).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
  });
});

describe("period comparisons", () => {
  it("hides a percent when the previous period is zero", () => {
    expect(periodChange("income", 100, 0, "vs last month")).toBeNull();
  });

  it("treats a drop in expenses as favorable", () => {
    expect(periodChange("expense", 80, 100, "vs last month")).toEqual({
      text: "↓ 20.0% vs last month",
      favorable: true,
    });
    expect(expenseTrend(114, 100, "vs last month")).toBe("14% higher vs last month");
  });
});

describe("collections", () => {
  const income = [
    payment({ id: "a", paidOn: "2026-11-02", amountReceivedPaise: 100000, productName: "Basic", method: "upi" }),
    payment({ id: "b", paidOn: "2026-11-02", amountReceivedPaise: 50000, productName: "Premium", method: "cash" }),
    payment({ id: "c", paidOn: "2026-10-02", amountReceivedPaise: 900000, productName: "Premium", method: "card" }),
  ];

  it("finds the strongest day and plan inside the range", () => {
    const range = { from: "2026-11-01", to: "2026-11-23" };
    expect(highestCollectionDay(income, range)).toEqual({ paidOn: "2026-11-02", amountPaise: 150000 });
    expect(topPlan(income, range)).toEqual({ name: "Basic", amountPaise: 100000 });
  });

  it("shares the three payment methods and ignores rows outside the range", () => {
    expect(methodShares(income, { from: "2026-11-01", to: "2026-11-23" })).toEqual({
      totalPaise: 150000,
      shares: [
        { method: "upi", amountPaise: 100000, percent: 67 },
        { method: "cash", amountPaise: 50000, percent: 33 },
        { method: "card", amountPaise: 0, percent: 0 },
      ],
    });
  });
});

describe("cashflow series", () => {
  it("fills empty days and nets income against expenses", () => {
    const points = cashflowSeries(
      [{ paidOn: "2026-11-02", amountReceivedPaise: 10000 }],
      [{ paidOn: "2026-11-03", amountPaise: 4000 }],
      { from: "2026-11-02", to: "2026-11-03" },
      "day",
    );
    expect(points.map((point) => point.netPaise)).toEqual([10000, -4000]);
    expect(points[0]?.incomePaise).toBe(10000);
    expect(points[1]?.expensePaise).toBe(4000);
  });
});

describe("activities", () => {
  const expense: Expense = {
    id: "e1",
    category: "Electricity",
    amountPaise: 800000,
    paidOn: "2026-11-21",
    notes: "Bill",
    createdAt: "2026-11-21T00:00:00.000Z",
  };

  it("filters expenses out when a payment method is selected", () => {
    const rows = toActivities(
      [payment({ id: "a", paidOn: "2026-11-23", amountReceivedPaise: 100000, method: "upi" })],
      [expense],
    );
    expect(filterActivities(rows, { query: "sazid", kind: "all", method: "upi", sort: "newest" })).toHaveLength(1);
    expect(filterActivities(rows, { query: "", kind: "expense", method: "all", sort: "amount" })[0]?.title).toBe("Electricity");
  });

  it("escapes commas in exported names", () => {
    const rows = toActivities(
      [payment({ id: "a", paidOn: "2026-11-23", amountReceivedPaise: 100, memberName: "Khan, Sazid" })],
      [],
    );
    expect(activitiesCsv(rows)).toContain('"Khan, Sazid"');
  });

  it("groups expense categories", () => {
    expect(categoryTotals([expense], { from: "2026-11-01", to: "2026-11-30" })).toEqual([
      { category: "Electricity", amountPaise: 800000 },
    ]);
  });
});
