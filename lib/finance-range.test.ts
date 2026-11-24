import { describe, expect, it } from "vitest";
import {
  currentLocalMonthRange,
  currentUtcMonth,
  financeRangeError,
  previousPeriodRange,
  settlementMonthError,
} from "@/lib/finance-range";

describe("financeRangeError", () => {
  it("accepts a leap-year year and rejects the day after 366", () => {
    expect(financeRangeError("2024-01-01", "2024-12-31")).toBeNull();
    expect(financeRangeError("2024-01-01", "2025-01-01")).toBe("The range can be at most 366 days");
  });

  it("accepts 366 days that cross a non-leap year", () => {
    expect(financeRangeError("2025-01-01", "2026-01-01")).toBeNull();
    expect(financeRangeError("2025-01-01", "2026-01-02")).toBe("The range can be at most 366 days");
  });

  it("rejects a start after the end", () => {
    expect(financeRangeError("2026-11-22", "2026-11-21")).toBe("The start date cannot be after the end date");
  });

  it("rejects a calendar date that does not exist", () => {
    expect(financeRangeError("2026-02-31", "2026-03-01")).toBe("Enter a valid date");
    expect(financeRangeError("2025-02-29", "2025-03-01")).toBe("Enter a valid date");
    expect(financeRangeError("2024-02-29", "2024-03-01")).toBeNull();
  });

  it("requires both dates", () => {
    expect(financeRangeError("", "2026-11-22")).toBe("Enter a start and end date");
  });
});

describe("settlement months", () => {
  const november = new Date("2026-11-22T10:00:00.000Z");

  it("uses the UTC month, including just after midnight UTC", () => {
    expect(currentUtcMonth(november)).toBe("2026-11");
    expect(currentUtcMonth(new Date("2026-12-01T00:30:00.000Z"))).toBe("2026-12");
  });

  it("accepts the current UTC month and earlier months", () => {
    expect(settlementMonthError("2026-11", november)).toBeNull();
    expect(settlementMonthError("2026-01", november)).toBeNull();
  });

  it("rejects a future month and a month that is not YYYY-MM", () => {
    expect(settlementMonthError("2026-12", november)).toBe("Choose this month or an earlier month");
    expect(settlementMonthError("2026-13", november)).toBe("Enter a month as YYYY-MM");
    expect(settlementMonthError("2026-11-01", november)).toBe("Enter a month as YYYY-MM");
  });
});

describe("previousPeriodRange", () => {
  it("covers the same days of the previous month", () => {
    expect(previousPeriodRange(new Date(2026, 10, 22))).toEqual({ from: "2026-10-01", to: "2026-10-22" });
  });

  it("crosses the year boundary", () => {
    expect(previousPeriodRange(new Date(2026, 0, 15))).toEqual({ from: "2025-12-01", to: "2025-12-15" });
  });

  it("ends on the last day of a shorter previous month", () => {
    expect(previousPeriodRange(new Date(2026, 2, 31))).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(previousPeriodRange(new Date(2024, 2, 31))).toEqual({ from: "2024-02-01", to: "2024-02-29" });
  });

  it("is always a valid range", () => {
    const range = previousPeriodRange(new Date(2026, 2, 31));
    expect(financeRangeError(range.from, range.to)).toBeNull();
  });
});

describe("currentLocalMonthRange", () => {
  it("starts on the first of the local month and ends today", () => {
    const range = currentLocalMonthRange(new Date(2026, 10, 22, 15, 0, 0));
    expect(range).toEqual({ from: "2026-11-01", to: "2026-11-22" });
    expect(financeRangeError(range.from, range.to)).toBeNull();
  });
});
