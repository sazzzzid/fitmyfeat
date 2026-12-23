import { describe, expect, it } from "vitest";
import {
  membershipPaymentSchema,
  todayPaidOn,
  toPaymentRequest,
} from "@/features/members/schemas/membership-payment-schema";

const valid = { amountRupees: "1500", paidOn: "2026-11-22", method: "cash" };

describe("membershipPaymentSchema", () => {
  it("sends the rupee amount unchanged, including zero and two decimals", () => {
    expect(toPaymentRequest({ ...valid, amountRupees: "0" }).amountReceived).toBe(0);
    expect(toPaymentRequest({ ...valid, amountRupees: "0.00" }).amountReceived).toBe(0);
    expect(toPaymentRequest({ ...valid, amountRupees: "9.99" }).amountReceived).toBe(9.99);
    expect(toPaymentRequest({ ...valid, amountRupees: "1000" }).amountReceived).toBe(1000);
  });

  it("rejects an amount above the stored maximum", () => {
    expect(membershipPaymentSchema.safeParse({ ...valid, amountRupees: "2147483647" }).success).toBe(true);
    expect(membershipPaymentSchema.safeParse({ ...valid, amountRupees: "2147483648" }).success).toBe(false);
    expect(membershipPaymentSchema.safeParse({ ...valid, amountRupees: "9.999" }).success).toBe(false);
  });

  it("accepts an amount below or above a list price", () => {
    const listPrice = 1500;
    const below = toPaymentRequest({ ...valid, amountRupees: "1" });
    const above = toPaymentRequest({ ...valid, amountRupees: "5000", method: "upi" });
    expect(below.amountReceived).toBeLessThan(listPrice);
    expect(above.amountReceived).toBeGreaterThan(listPrice);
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
