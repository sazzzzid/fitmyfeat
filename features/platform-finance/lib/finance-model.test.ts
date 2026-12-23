import { describe, expect, it } from "vitest";
import {
  ALL_GYMS,
  buildLookups,
  chargesCsv,
  defaultFinanceFilters,
  filterCharges,
  gymLabel,
  gymOptions,
  localDay,
  paymentCountLabel,
  shortId,
  subscriptionLabel,
} from "@/features/platform-finance/lib/finance-model";
import type { PlatformCharge } from "@/features/platform-finance/types/platform-finance";
import type { AdminSubscription } from "@/features/subscriptions";

function subscription(id: string, gymId: string, gymName: string | null, planName: string): AdminSubscription {
  return {
    id,
    gymId,
    gymName,
    ownerEmail: "owner@example.com",
    status: "active",
    planCode: "pro",
    planName,
    priceMonthlyPaise: 99900,
    currency: "INR",
    featureFlags: [],
    maxMembers: null,
    maxStaff: null,
    maxBranches: null,
    currentPeriodStart: null,
    currentPeriodEnd: null,
    createdAt: "2026-11-01T00:00:00.000Z",
  };
}

function charge(id: string, gymId: string, recordedAt: string): PlatformCharge {
  return {
    id,
    gymId,
    gymName: gymId === "gym-a" ? "Alpha Gym" : null,
    subscriptionId: "sub-1",
    planName: "Pro",
    amount: 99900,
    commissionPercent: 10,
    commission: 9990,
    status: "paid",
    recordedAt,
    refundedAt: null,
  };
}

const LOOKUPS = buildLookups([subscription("sub-1", "gym-a", "Alpha Gym", "Pro"), subscription("sub-2", "gym-b", null, "Basic")]);

describe("lookups", () => {
  it("names gyms and subscriptions from the subscriptions list", () => {
    expect(gymLabel("gym-a", LOOKUPS)).toBe("Alpha Gym");
    expect(gymLabel("gym-b", LOOKUPS)).toBe("Unnamed gym");
    expect(gymLabel("gym-z", LOOKUPS)).toBe("Unknown gym");
    expect(subscriptionLabel("sub-1", LOOKUPS)).toBe("Pro");
    expect(subscriptionLabel("sub-9", LOOKUPS)).toBe("Subscription");
  });

  it("prefers a real gym name over an earlier unnamed one", () => {
    const lookups = buildLookups([subscription("s1", "g", null, "Pro"), subscription("s2", "g", "Named", "Pro")]);
    expect(gymLabel("g", lookups)).toBe("Named");
  });

  it("shortens ids", () => {
    expect(shortId("acf43900-1111-2222-3333-444455556666")).toBe("acf43900");
    expect(shortId("abc")).toBe("abc");
  });
});

describe("filterCharges", () => {
  const noon = (day: string) => new Date(`${day}T12:00:00`).toISOString();
  const charges = [
    charge("c1", "gym-a", noon("2026-11-10")),
    charge("c2", "gym-b", noon("2026-11-20")),
    charge("c3", "gym-a", noon("2026-10-30")),
  ];

  it("keeps charges inside the inclusive day range", () => {
    const result = filterCharges(charges, { from: "2026-11-01", to: "2026-11-24", gymId: ALL_GYMS });
    expect(result.map((item) => item.id)).toEqual(["c1", "c2"]);
    const edge = filterCharges(charges, { from: "2026-11-10", to: "2026-11-10", gymId: ALL_GYMS });
    expect(edge.map((item) => item.id)).toEqual(["c1"]);
  });

  it("narrows to one gym", () => {
    const result = filterCharges(charges, { from: "2026-10-01", to: "2026-11-30", gymId: "gym-a" });
    expect(result.map((item) => item.id)).toEqual(["c1", "c3"]);
  });

  it("formats a local calendar day", () => {
    expect(localDay(new Date(2026, 10, 5, 23, 30).toISOString())).toBe("2026-11-05");
  });
});

describe("gymOptions", () => {
  it("lists all gyms first, then each charge gym by name", () => {
    const named = charge("c1", "gym-a", "2026-11-10T00:00:00.000Z");
    const unnamed = charge("c2", "gym-z", "2026-11-10T00:00:00.000Z");
    const options = gymOptions([unnamed, named]);
    expect(options[0]).toEqual({ value: ALL_GYMS, label: "All gyms" });
    expect(options.map((option) => option.label)).toEqual(["All gyms", "Alpha Gym", "gym-z"]);
  });
});

describe("defaults and copy", () => {
  it("starts with the given range, every status, and every gym", () => {
    expect(defaultFinanceFilters({ from: "2026-11-01", to: "2026-11-24" })).toEqual({
      from: "2026-11-01",
      to: "2026-11-24",
      status: "all",
      gymId: ALL_GYMS,
    });
  });

  it("pluralizes the payment count", () => {
    expect(paymentCountLabel(1)).toBe("1 payment");
    expect(paymentCountLabel(0)).toBe("0 payments");
    expect(paymentCountLabel(12)).toBe("12 payments");
  });
});

describe("chargesCsv", () => {
  it("exports the visible charges, with paise and a quoted gym name", () => {
    const row = charge("c1", "gym-a", "2026-11-10T06:30:00.000Z");
    row.gymName = "Alpha, Gym";
    row.refundedAt = "2026-11-11T06:30:00.000Z";
    const csv = chargesCsv([row]);
    expect(csv.split("\n")[0]).toBe(
      "Recorded at,Gym,Gym id,Subscription,Subscription id,Amount paise,Commission paise,Commission percent,Status,Refunded at",
    );
    expect(csv).toContain('"Alpha, Gym"');
    expect(csv).toContain("99900,9990,10,paid,2026-11-11T06:30:00.000Z");
  });
});
