import { describe, expect, it } from "vitest";
import {
  adjustmentAmountError,
  balanceAmountError,
  canMarkReady,
  canRecordBalance,
  counterWarnings,
  searchParams,
  toAdjustmentAmount,
  toBalancePayment,
  toHandoverRequest,
} from "@/features/marketplace/pickups/lib/counter";

describe("counter pickup", () => {
  it("sends a signed adjustment in rupees and rejects zero", () => {
    expect(toAdjustmentAmount("-100")).toBe(-100);
    expect(toAdjustmentAmount("50.5")).toBe(50.5);
    expect(adjustmentAmountError("-100")).toBeNull();
    expect(adjustmentAmountError("0")).toMatch(/non-zero/);
    expect(adjustmentAmountError("-0.00")).toMatch(/non-zero/);
    expect(adjustmentAmountError("1.555")).toMatch(/2 decimals/);
    expect(adjustmentAmountError("-21474836.48")).toMatch(/at most/);
  });

  it("checks a balance amount in rupees", () => {
    expect(balanceAmountError("400.50")).toBeNull();
    expect(balanceAmountError("0")).toMatch(/at least/);
    expect(balanceAmountError("21474836.47")).toBeNull();
    expect(balanceAmountError("21474836.48")).toMatch(/at most/);
  });

  it("sends a balance payment in rupees and omits a blank note", () => {
    const body = toBalancePayment({ amountRupees: "400.50", method: "cash", note: "  " }, "cash-part-01");
    expect(body).toEqual({ amount: 400.5, method: "cash", idempotencyKey: "cash-part-01" });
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
