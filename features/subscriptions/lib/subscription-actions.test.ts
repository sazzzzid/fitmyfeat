import { describe, expect, it } from "vitest";
import { canMarkSubscriptionFailed, parseStatusFilter, subscriptionAction } from "@/features/subscriptions/lib/subscription-actions";

describe("parseStatusFilter", () => {
  it.each(["trialing", "pending_payment", "active", "failed", "expired"] as const)("keeps %s", (status) => {
    expect(parseStatusFilter(status)).toBe(status);
  });

  it.each([null, "", "bogus", "all", "ACTIVE"])("falls back to all for %s", (value) => {
    expect(parseStatusFilter(value)).toBe("all");
  });
});

describe("subscriptionAction", () => {
  it("marks a pending request paid", () => {
    expect(subscriptionAction("pending_payment")).toBe("mark_paid");
  });

  it("renews an active subscription", () => {
    expect(subscriptionAction("active")).toBe("renew");
  });

  it("offers nothing for a trial", () => {
    expect(subscriptionAction("trialing")).toBeNull();
  });

  it("offers nothing for an expired subscription", () => {
    expect(subscriptionAction("expired")).toBeNull();
  });

  it("offers nothing for a failed subscription", () => {
    expect(subscriptionAction("failed")).toBeNull();
  });
});

describe("canMarkSubscriptionFailed", () => {
  it("allows only a pending request", () => {
    expect(canMarkSubscriptionFailed("pending_payment")).toBe(true);
    expect(canMarkSubscriptionFailed("trialing")).toBe(false);
    expect(canMarkSubscriptionFailed("active")).toBe(false);
    expect(canMarkSubscriptionFailed("failed")).toBe(false);
    expect(canMarkSubscriptionFailed("expired")).toBe(false);
  });
});
