import { describe, expect, it } from "vitest";
import {
  addRupees,
  formatCount,
  formatDate,
  formatDateTime,
  formatDay,
  formatDays,
  formatLimit,
  formatMonth,
  formatPlanEnd,
  formatRelativeTime,
  formatRupees,
  hasAtMostTwoDecimals,
  humanizeFlag,
  indiaDay,
  MAX_RUPEES,
  parseRupees,
  rupeeText,
  sameRupees,
} from "@/lib/format";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

describe("formatRupees", () => {
  it("formats zero", () => {
    expect(formatRupees(0)).toBe(inr.format(0));
  });

  it("shows the rupee amount as it is, with Indian grouping and 2 decimals", () => {
    expect(formatRupees(1499)).toMatch(/^₹\s?1,499\.00$/u);
    expect(formatRupees(499.5)).toMatch(/^₹\s?499\.50$/u);
    expect(formatRupees(150000)).toContain("1,50,000.00");
  });

  it("formats the largest amount the API accepts", () => {
    expect(formatRupees(MAX_RUPEES)).toContain("2,14,74,836.47");
  });

  it("keeps a negative amount negative", () => {
    expect(formatRupees(-4)).toBe(inr.format(-4));
  });
});

describe("rupee helpers", () => {
  it("parses typed rupees with up to 2 decimals", () => {
    expect(parseRupees(" 499.50 ")).toBe(499.5);
    expect(parseRupees("1.555")).toBeNull();
    expect(parseRupees("-1")).toBeNull();
  });

  it("adds amounts without floating-point drift", () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(addRupees(0.1, 0.2)).toBe(0.3);
    expect(addRupees(1499.99, -500.5)).toBe(999.49);
    expect(addRupees()).toBe(0);
  });

  it("writes form-data text with 2 decimals", () => {
    expect(rupeeText(499.5)).toBe("499.50");
    expect(rupeeText(1000)).toBe("1000.00");
  });

  it("checks decimals and equality to the second decimal", () => {
    expect(hasAtMostTwoDecimals(1.5)).toBe(true);
    expect(hasAtMostTwoDecimals(0.29)).toBe(true);
    expect(hasAtMostTwoDecimals(1.555)).toBe(false);
    expect(sameRupees(0.1 + 0.2, 0.3)).toBe(true);
    expect(sameRupees(1, 1.01)).toBe(false);
  });
});

describe("formatCount", () => {
  it("groups a count", () => {
    expect(formatCount(1200)).toBe(new Intl.NumberFormat("en-IN").format(1200));
  });
});

describe("calendar dates", () => {
  it("formats a day without moving it", () => {
    const expected = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(
      new Date("2026-11-22T00:00:00.000Z"),
    );
    expect(formatDay("2026-11-22")).toBe(expected);
    expect(formatDay("2026-11-22")).toContain("22");
  });

  it("formats a month without moving it", () => {
    const expected = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }).format(
      new Date("2026-11-01T00:00:00.000Z"),
    );
    expect(formatMonth("2026-11")).toBe(expected);
  });
});

describe("formatLimit", () => {
  it("shows null as Unlimited", () => {
    expect(formatLimit(null)).toBe("Unlimited");
  });

  it("formats numbers with Indian grouping", () => {
    expect(formatLimit(0)).toBe("0");
    expect(formatLimit(100000)).toBe("1,00,000");
  });
});

describe("humanizeFlag", () => {
  it.each([
    ["advanced_reports", "Advanced reports"],
    ["sms2", "Sms2"],
    ["a", "A"],
    ["multi_branch_sync", "Multi branch sync"],
  ])("turns %s into %s", (key, label) => {
    expect(humanizeFlag(key)).toBe(label);
  });
});

describe("formatDate", () => {
  it("formats an ISO timestamp with the en-IN medium date style", () => {
    const iso = "2026-12-22T10:30:00.000Z";
    expect(formatDate(iso)).toBe(new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(iso)));
  });
});

describe("formatPlanEnd and indiaDay", () => {
  it("shows a 23:59:59.999 IST end on its India date, whatever the browser time zone", () => {
    const end = "2026-12-22T18:29:59.999Z";
    expect(formatPlanEnd(end)).toBe(new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(2026, 11, 22)));
    expect(indiaDay(new Date(end))).toBe("2026-12-22");
    expect(indiaDay(new Date("2026-12-22T18:30:00.000Z"))).toBe("2026-12-23");
  });
});

describe("formatDateTime", () => {
  it("includes the year and is not the date-only value", () => {
    const iso = "2026-06-15T18:45:00.000Z";
    const result = formatDateTime(iso);
    expect(result).toBe(new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)));
    expect(result).toContain("2026");
    expect(result).not.toBe(formatDate(iso));
  });
});

describe("formatDays", () => {
  it("singularizes one day", () => {
    expect(formatDays(1)).toBe("1 day");
  });
  it("pluralizes every other count", () => {
    expect(formatDays(0)).toBe("0 days");
    expect(formatDays(30)).toBe("30 days");
    expect(formatDays(3650)).toBe("3650 days");
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-06-15T12:00:00.000Z");

  it("returns Just now for recent timestamps", () => {
    expect(formatRelativeTime("2026-06-15T11:59:30.000Z", now)).toBe("Just now");
  });

  it("uses compact minutes and hours", () => {
    expect(formatRelativeTime("2026-06-15T11:50:00.000Z", now)).toBe("10m ago");
    expect(formatRelativeTime("2026-06-15T10:00:00.000Z", now)).toBe("2h ago");
  });

  it("falls back to a calendar date after a week", () => {
    expect(formatRelativeTime("2026-05-01T12:00:00.000Z", now)).toBe(formatDate("2026-05-01T12:00:00.000Z"));
  });
});
