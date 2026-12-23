import { describe, expect, it } from "vitest";
import {
  adjustmentPaiseError,
  canMarkReady,
  canRecordBalance,
  counterWarnings,
  searchParams,
  toAdjustmentPaise,
  toBalancePayment,
  toHandoverRequest,
} from "@/features/marketplace/pickups/lib/counter";

describe("counter pickup", () => {
  it("converts a signed rupee adjustment to paise and rejects zero", () => {
    expect(toAdjustmentPaise("-100")).toBe(-10000);
    expect(toAdjustmentPaise("50.5")).toBe(5050);
    expect(adjustmentPaiseError("0")).toMatch(/non-zero/);
    expect(adjustmentPaiseError("-0.00")).toMatch(/non-zero/);
  });

  it("sends a balance payment in paise and omits a blank note", () => {
    const body = toBalancePayment({ amountRupees: "400", method: "cash", note: "  " }, "cash-part-01");
    expect(body).toEqual({ amountPaise: 40000, method: "cash", idempotencyKey: "cash-part-01" });
    expect(body).not.toHaveProperty("note");
  });

  it("does not send a collector name when the member collects", () => {
    expect(toHandoverRequest({
      memberConfirmed: true,
      collectorName: "Asha Sharma",
      confirmed: true,
      idempotencyKey: "handover-0001",
    })).toEqual({ confirm: true, memberConfirmed: true, idempotencyKey: "handover-0001" });
    expect(toHandoverRequest({
      memberConfirmed: false,
      collectorName: " Asha Sharma ",
      confirmed: true,
      idempotencyKey: "handover-0001",
    })).toEqual({
      confirm: true,
      memberConfirmed: false,
      collectorName: "Asha Sharma",
      idempotencyKey: "handover-0001",
    });
    expect(toHandoverRequest({
      memberConfirmed: false,
      collectorName: "",
      confirmed: true,
      idempotencyKey: "handover-0001",
    })).toEqual({ error: "Collector name is required" });
    expect(toHandoverRequest({
      memberConfirmed: true,
      collectorName: "",
      confirmed: false,
      idempotencyKey: "handover-0001",
    })).toEqual({ error: "Product handover must be confirmed" });
  });

  it("requires one search field and keeps both when both are entered", () => {
    expect(searchParams("", "")).toEqual({ error: "Enter a reservation number or a member name or contact." });
    expect(searchParams("RSV", "")).toEqual({ error: "Reservation number must be 4 to 40 characters." });
    expect(searchParams("RSV-1", " Ada ")).toEqual({ reservationNumber: "RSV-1", member: "Ada" });
  });

  it("warns on an expired membership or a different branch without blocking handover", () => {
    expect(counterWarnings({
      membershipStatus: "expired",
      branchChanged: true,
      branchName: "Main",
      memberBranchName: "North",
    })).toEqual([
      "Membership is expired. Pickup is still allowed.",
      "The member's branch is North. Pickup stays at Main.",
    ]);
    expect(counterWarnings({
      membershipStatus: "active",
      branchChanged: false,
      branchName: "Main",
      memberBranchName: "Main",
    })).toEqual([]);
    expect(canMarkReady("payment_verified")).toBe(true);
    expect(canMarkReady("ready_for_pickup")).toBe(false);
    expect(canRecordBalance("ready_for_pickup")).toBe(true);
    expect(canRecordBalance("payment_verified")).toBe(false);
  });
});
