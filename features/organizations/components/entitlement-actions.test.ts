import { describe, expect, it } from "vitest";
import { currentEntitlement, periodIsOpen, resumableSubscription } from "@/features/organizations/components/entitlement-actions";
import type { OrganizationSubscription } from "@/features/subscriptions";

const now = Date.parse("2026-11-15T00:00:00.000Z");

function row(change: Partial<OrganizationSubscription> & Pick<OrganizationSubscription, "id" | "status">): OrganizationSubscription {
  return {
    planCode: "pro",
    planName: "Pro",
    priceMonthlyPaise: 10000,
    currency: "INR",
    featureFlags: [],
    features: { customDomain: false, memberApp: false, crm: false, analytics: false },
    maxMembers: null,
    maxStaff: 2,
    maxBranches: 0,
    maxStorageBytes: 1024,
    billingInterval: "monthly",
    currentPeriodStart: "2026-11-01T00:00:00.000Z",
    currentPeriodEnd: "2026-12-01T00:00:00.000Z",
    createdAt: "2026-11-01T00:00:00.000Z",
    ...change,
  };
}

describe("organization entitlement", () => {
  it("uses the newest trialing or active row that is still inside its period", () => {
    const current = row({ id: "new", status: "active", createdAt: "2026-11-10T00:00:00.000Z" });
    const older = row({ id: "old", status: "trialing", createdAt: "2026-10-01T00:00:00.000Z" });
    const expired = row({ id: "past", status: "expired", currentPeriodEnd: "2026-11-01T00:00:00.000Z" });
    expect(currentEntitlement([current, older, expired], now)?.id).toBe("new");
    expect(currentEntitlement([expired], now)).toBeNull();
    expect(periodIsOpen("2026-11-15T00:00:00.000Z", now)).toBe(false);
  });

  it("offers resume only for a suspended row whose period has not ended", () => {
    const open = row({ id: "open", status: "suspended" });
    const ended = row({ id: "ended", status: "suspended", currentPeriodEnd: "2026-11-01T00:00:00.000Z" });
    expect(resumableSubscription([ended, open], now)?.id).toBe("open");
    expect(resumableSubscription([ended], now)).toBeNull();
  });
});
