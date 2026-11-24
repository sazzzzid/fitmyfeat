import { describe, expect, it } from "vitest";
import {
  membershipPaymentSchema,
  todayPaidOn,
  toPaymentRequest,
} from "@/components/owner/membership-payment-schema";

const valid = { amountRupees: "1500", paidOn: "2026-11-22", method: "cash" };

describe("membershipPaymentSchema", () => {
  it("converts rupees, including zero", () => {
    expect(toPaymentRequest({ ...valid, amountRupees: "0" }).amountReceivedPaise).toBe(0);
    expect(toPaymentRequest({ ...valid, amountRupees: "0.00" }).amountReceivedPaise).toBe(0);
    expect(toPaymentRequest({ ...valid, amountRupees: "1500.50" }).amountReceivedPaise).toBe(150050);
  });

  it("rejects an amount above the paise ceiling", () => {
    expect(membershipPaymentSchema.safeParse({ ...valid, amountRupees: "21474836.47" }).success).toBe(true);
    expect(membershipPaymentSchema.safeParse({ ...valid, amountRupees: "21474836.48" }).success).toBe(false);
  });

  it("accepts an amount below or above a list price", () => {
    const listPricePaise = 150_000;
    const below = toPaymentRequest({ ...valid, amountRupees: "1" });
    const above = toPaymentRequest({ ...valid, amountRupees: "5000", method: "upi" });
    expect(below.amountReceivedPaise).toBeLessThan(listPricePaise);
    expect(above.amountReceivedPaise).toBeGreaterThan(listPricePaise);
  });

  it("accepts cash, UPI, and card only", () => {
    expect(membershipPaymentSchema.safeParse({ ...valid, method: "cash" }).success).toBe(true);
    expect(membershipPaymentSchema.safeParse({ ...valid, method: "upi" }).success).toBe(true);
    expect(membershipPaymentSchema.safeParse({ ...valid, method: "card" }).success).toBe(true);
    expect(membershipPaymentSchema.safeParse({ ...valid, method: "bank" }).success).toBe(false);
    expect(membershipPaymentSchema.safeParse({ ...valid, method: "" }).success).toBe(false);
  });

  it("requires a real calendar date", () => {
    expect(membershipPaymentSchema.safeParse({ ...valid, paidOn: "2026-11-22" }).success).toBe(true);
    expect(membershipPaymentSchema.safeParse({ ...valid, paidOn: "2026-02-31" }).success).toBe(false);
    expect(membershipPaymentSchema.safeParse({ ...valid, paidOn: "22-11-2026" }).success).toBe(false);
  });
});

describe("todayPaidOn", () => {
  it("uses the local calendar date", () => {
    expect(todayPaidOn(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    expect(todayPaidOn()).toBe(`${today.getFullYear()}-${month}-${day}`);
  });
});
