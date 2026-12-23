import { describe, expect, it } from "vitest";
import {
  activitiesCsv,
  cashflowSeries,
  categoryTotals,
  chartBucket,
  comparisonLabel,
  comparisonRange,
  expenseTrend,
  highestCollectionDay,
  methodShares,
  periodChange,
  toActivities,
  topPlan,
  transactionActivity,
} from "@/features/gym-finance/lib/dashboard-model";
import type { Expense, GymIncome } from "@/features/gym-finance/types/finance";


function payment(partial: Partial<GymIncome> & Pick<GymIncome, "id" | "paidOn" | "amountReceived">): GymIncome {
  return {
    memberId: "m1",
    memberName: "Sazid Khan",
    productName: "Basic",
    action: "assign",
    listPrice: partial.amountReceived,
    method: "upi",
    createdAt: `${partial.paidOn}T00:00:00.000Z`,
    ...partial,
  };
}

describe("comparison ranges", () => {
  it("compares this month so far with the same dates last month", () => {
    const range = { from: "2026-11-01", to: "2026-11-23" };
    expect(comparisonRange(range)).toEqual({ from: "2026-10-01", to: "2026-10-23" });
    expect(comparisonLabel(range)).toBe("vs last month");
  });
  it("clamps a month shift that would land past the end of February", () => {
    expect(comparisonRange({ from: "2026-03-01", to: "2026-03-31" })).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
  });
  it("compares any other range with the same number of days just before it", () => {
    const range = { from: "2026-12-04", to: "2026-12-10" };
    expect(comparisonRange(range)).toEqual({ from: "2026-11-27", to: "2026-12-03" });
    expect(comparisonLabel(range)).toBe("vs previous period");
  });
  it("uses daily bars up to 62 days and monthly bars beyond", () => {
    expect(chartBucket({ from: "2026-10-01", to: "2026-12-01" })).toBe("day");
    expect(chartBucket({ from: "2026-01-01", to: "2026-12-31" })).toBe("month");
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
    payment({ id: "a", paidOn: "2026-11-02", amountReceived: 100000, productName: "Basic", method: "upi" }),
    payment({ id: "b", paidOn: "2026-11-02", amountReceived: 50000, productName: "Premium", method: "cash" }),
    payment({ id: "c", paidOn: "2026-10-02", amountReceived: 900000, productName: "Premium", method: "card" }),
  ];

  it("finds the strongest day and plan inside the range", () => {
    const range = { from: "2026-11-01", to: "2026-11-23" };
    expect(highestCollectionDay(income, range)).toEqual({ paidOn: "2026-11-02", amount: 150000 });
    expect(topPlan(income, range)).toEqual({ name: "Basic", amount: 100000 });
  });

  it("shares the three payment methods and ignores rows outside the range", () => {
    expect(methodShares(income, { from: "2026-11-01", to: "2026-11-23" })).toEqual({
      total: 150000,
      shares: [
        { method: "upi", amount: 100000, percent: 67 },
        { method: "cash", amount: 50000, percent: 33 },
        { method: "card", amount: 0, percent: 0 },
      ],
    });
  });
});

describe("cashflow series", () => {
  it("fills empty days and nets income against expenses", () => {
    const points = cashflowSeries(
      [{ paidOn: "2026-11-02", amountReceived: 10000 }],
      [{ paidOn: "2026-11-03", amount: 4000 }],
      { from: "2026-11-02", to: "2026-11-03" },
      "day",
    );
    expect(points.map((point) => point.net)).toEqual([10000, -4000]);
    expect(points[0]?.income).toBe(10000);
    expect(points[1]?.expense).toBe(4000);
  });
});

describe("activities", () => {
  const expense: Expense = {
    id: "e1",
    category: "Electricity",
    amount: 800000,
    paidOn: "2026-11-21",
    notes: "Bill",
    createdAt: "2026-11-21T00:00:00.000Z",
  };

  it("maps server transactions onto table rows", () => {
    const base = { paidOn: "2026-11-23", createdAt: "2026-11-23T00:00:00.000Z", amount: 1000, action: null, listPrice: null };
    const income = transactionActivity({
      ...base,
      id: "p1",
      kind: "income",
      method: "upi",
      memberId: "m1",
      memberName: "Sazid",
      productName: "Monthly",
      category: null,
      notes: null,
    });
    expect(income).toMatchObject({ id: "income:p1", paymentId: "p1", title: "Sazid", detail: "Monthly", memberId: "m1" });
    const spent = transactionActivity({
      ...base,
      id: "e1",
      kind: "expense",
      method: null,
      memberId: null,
      memberName: null,
      productName: null,
      category: "Rent",
      notes: "",
    });
    expect(spent).toMatchObject({ id: "expense:e1", paymentId: null, title: "Rent", detail: "—", method: null });
  });
  it("escapes commas in exported names", () => {
    const rows = toActivities(
      [payment({ id: "a", paidOn: "2026-11-23", amountReceived: 100, memberName: "Khan, Sazid" })],
      [],
    );
    expect(activitiesCsv(rows)).toContain('"Khan, Sazid"');
  });

  it("groups expense categories", () => {
    expect(categoryTotals([expense], { from: "2026-11-01", to: "2026-11-30" })).toEqual([
      { category: "Electricity", amount: 800000 },
    ]);
  });
});
