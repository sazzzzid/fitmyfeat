import { describe, expect, it } from "vitest";
import { planActions } from "@/features/subscriptions/components/owner/plan-actions";
import type { SubscriptionStatus } from "@/constants/permissions";
import type { MySubscriptionResponse, Subscription } from "@/features/subscriptions/types/subscription";

const pro = { code: "pro", trialDays: 14 };
const basic = { code: "basic", trialDays: 7 };

function subscription(planCode: string, status: SubscriptionStatus): Subscription {
  const pending = status === "pending_payment";
  return {
    id: `${planCode}-${status}`,
    status,
    planCode,
    planName: planCode,
    priceMonthlyPaise: 0,
    currency: "INR",
    featureFlags: [],
    maxMembers: 0,
    maxStaff: 0,
    maxBranches: 0,
    currentPeriodStart: pending ? null : "2026-11-01T00:00:00.000Z",
    currentPeriodEnd: pending ? null : "2026-12-01T00:00:00.000Z",
    createdAt: "2026-11-01T00:00:00.000Z",
  };
}

function me(change: Partial<MySubscriptionResponse> = {}): MySubscriptionResponse {
  return { current: null, pending: null, trialUsed: false, ...change };
}

describe("planActions", () => {
  it("allows a trial and a request when the gym has no subscription", () => {
    expect(planActions(pro, me())).toEqual({ canStartTrial: true, request: "request" });
  });

  it("shows nothing without subscription data", () => {
    expect(planActions(pro, null)).toEqual({ canStartTrial: false, request: "hidden" });
  });

  it("does not offer a trial for a plan with no trial days", () => {
    expect(planActions({ code: "pro", trialDays: 0 }, me())).toEqual({ canStartTrial: false, request: "request" });
  });

  it("does not offer a trial once the gym has used it", () => {
    expect(planActions(pro, me({ trialUsed: true }))).toEqual({ canStartTrial: false, request: "request" });
  });

  it("allows a request but no trial while a trial is running", () => {
    const state = me({ current: subscription("pro", "trialing"), trialUsed: true });
    expect(planActions(pro, state)).toEqual({ canStartTrial: false, request: "request" });
    expect(planActions(basic, state)).toEqual({ canStartTrial: false, request: "request" });
  });

  it("hides the request for the active plan in effect", () => {
    expect(planActions(pro, me({ current: subscription("pro", "active") }))).toEqual({
      canStartTrial: false,
      request: "hidden",
    });
  });

  it("allows a request for a different plan while another plan is active", () => {
    expect(planActions(basic, me({ current: subscription("pro", "active") }))).toEqual({
      canStartTrial: false,
      request: "request",
    });
  });

  it("offers a trial after an expired paid plan if the trial was never used", () => {
    expect(planActions(pro, me({ current: subscription("pro", "expired") }))).toEqual({
      canStartTrial: true,
      request: "request",
    });
  });

  it("offers only a request after an expired trial", () => {
    expect(planActions(pro, me({ current: subscription("pro", "expired"), trialUsed: true }))).toEqual({
      canStartTrial: false,
      request: "request",
    });
  });

  it("marks the plan of the pending request as requested", () => {
    expect(planActions(pro, me({ pending: subscription("pro", "pending_payment") })).request).toBe("requested");
  });

  it("offers to switch a pending request to a different plan", () => {
    expect(planActions(basic, me({ pending: subscription("pro", "pending_payment") })).request).toBe("switch");
  });

  it("keeps the trial available while only a request is pending", () => {
    expect(planActions(pro, me({ pending: subscription("basic", "pending_payment") })).canStartTrial).toBe(true);
  });
});
