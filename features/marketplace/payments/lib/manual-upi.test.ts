import { describe, expect, it } from "vitest";
import {
  amountError,
  canRecordUpiPayment,
  correctionRequest,
  creditedBlockReason,
  deadlineStillOpen,
  paidAtError,
  paymentKeyAnchor,
  paymentWarnings,
  expiredProofNotice,
  paymentRecordedNotice,
  resolvePaymentKey,
  reviewActions,
  screenshotError,
  PAYMENT_SCREENSHOT_MESSAGE,
  toManualUpiSubmission,
  utrError,
} from "@/features/marketplace/payments/lib/manual-upi";

const NOW = Date.parse("2026-08-14T12:00:00.000Z");
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe("manual UPI payment", () => {
  it("sends rupees and omits a blank UTR and comment", () => {
    const body = toManualUpiSubmission(
      {
        amountRupees: "10.50",
        paidAtLocal: "2026-08-14T10:30",
        payerUpi: "Member@Bank",
        paidToUpi: " gym@upi ",
        utr: " ",
        comment: "",
      },
      "paykey_12",
    );
    expect(body.amount).toBe(10.5);
    expect(body.payerUpi).toBe("member@bank");
    expect(body.paidToUpi).toBe("gym@upi");
    expect(body.idempotencyKey).toBe("paykey_12");
    expect(body.utr).toBeUndefined();
    expect(body.comment).toBeUndefined();
    expect(body).not.toHaveProperty("upiPin");
    expect(new Date(body.paidAt).getFullYear()).toBe(2026);
  });

  it("rejects a future payment time beyond five minutes and a short UTR", () => {
    expect(paidAtError(new Date(NOW + 4 * 60 * 1000).toISOString(), NOW)).toBeNull();
    expect(paidAtError(new Date(NOW + 6 * 60 * 1000).toISOString(), NOW)).toMatch(/5 minutes/);
    expect(utrError("")).toBeNull();
    expect(utrError("AB12")).toMatch(/6 to 35/);
    expect(amountError("0")).toMatch(/0\.01/);
    expect(amountError("10.5")).toBeNull();
    expect(amountError("1.555")).not.toBeNull();
    expect(amountError("21474836.47")).toBeNull();
    expect(amountError("21474836.48")).toMatch(/at most/);
  });

  it("accepts a real image and refuses a GIF or a file over 5 MB", () => {
    expect(screenshotError({ size: PNG.length, type: "image/png", bytes: PNG })).toBeNull();
    expect(screenshotError({ size: PNG.length, type: "image/gif", bytes: PNG })).toBe(PAYMENT_SCREENSHOT_MESSAGE);
    expect(screenshotError({ size: 5_000_001, type: "image/png", bytes: PNG })).toBe(PAYMENT_SCREENSHOT_MESSAGE);
  });

  it("reuses one submission key until the rejection attempt changes", () => {
    const mint = () => "secondkey";
    expect(paymentKeyAnchor("awaiting_payment", null)).toBe("open");
    expect(paymentKeyAnchor("payment_rejected", "attempt-1")).toBe("rejected:attempt-1");
    expect(resolvePaymentKey({ key: "firstkey1", anchor: "open" }, "open", mint)).toEqual({
      key: "firstkey1",
      anchor: "open",
    });
    expect(resolvePaymentKey({ key: "firstkey1", anchor: "open" }, "rejected:attempt-1", mint)).toEqual({
      key: "secondkey",
      anchor: "rejected:attempt-1",
    });
    expect(resolvePaymentKey({ key: "short", anchor: "open" }, "open", mint).key).toBe("secondkey");
  });

  it("shows the record form only for an open UPI deadline", () => {
    const future = new Date(NOW + 60_000).toISOString();
    const past = new Date(NOW - 60_000).toISOString();
    expect(canRecordUpiPayment({ status: "awaiting_payment", paymentMethod: "upi", deadline: past, now: NOW })).toBe(true);
    expect(canRecordUpiPayment({ status: "payment_rejected", paymentMethod: "upi", deadline: future, now: NOW })).toBe(true);
    expect(canRecordUpiPayment({ status: "payment_rejected", paymentMethod: "upi", deadline: past, now: NOW })).toBe(false);
    expect(canRecordUpiPayment({ status: "payment_rejected", paymentMethod: "upi", deadline: null, now: NOW })).toBe(true);
    expect(canRecordUpiPayment({ status: "awaiting_payment", paymentMethod: "recorded", deadline: future, now: NOW })).toBe(false);
    expect(canRecordUpiPayment({ status: "payment_under_review", paymentMethod: "upi", deadline: future, now: NOW })).toBe(false);
    expect(canRecordUpiPayment({ status: "payment_mismatch", paymentMethod: "upi", deadline: future, now: NOW })).toBe(false);
    expect(deadlineStillOpen(past, NOW)).toBe(false);
  });

  it("enables credited only when the bank checks pass, including after escalation", () => {
    const ready = {
      status: "payment_under_review",
      amountMatches: true,
      paidToUpi: "gym@upi",
      upiId: "gym@upi",
      duplicateUtr: false,
    };
    expect(creditedBlockReason(ready)).toBeNull();
    expect(creditedBlockReason({ ...ready, duplicateUtr: true })).toMatch(/UTR/);
    expect(creditedBlockReason({ ...ready, paidToUpi: "other@upi" })).toMatch(/configured UPI/);
    expect(creditedBlockReason({ ...ready, amountMatches: false })).toMatch(/advance/);
    expect(creditedBlockReason({ ...ready, status: "payment_mismatch" })).toMatch(/under review/);
    expect(reviewActions("payment_under_review")).toEqual({
      bank: true,
      reject: true,
      correct: false,
      ready: false,
      pickup: false,
    });
    expect(reviewActions("payment_mismatch").bank).toBe(false);
    expect(reviewActions("payment_mismatch").reject).toBe(true);
    expect(reviewActions("reconciliation_required").bank).toBe(false);
    expect(reviewActions("payment_verified")).toMatchObject({ correct: true, ready: true, bank: false });
  });

  it("treats duplicate and amount flags as warnings, not as approval", () => {
    expect(paymentWarnings({
      duplicateUtr: true,
      duplicateScreenshot: false,
      utrMissing: true,
      amountMatches: false,
      hasAttempt: true,
    }).map((warning) => warning.id)).toEqual(["duplicate-utr", "utr-missing", "amount"]);
    expect(paymentWarnings({
      duplicateUtr: true,
      duplicateScreenshot: true,
      utrMissing: true,
      amountMatches: false,
      hasAttempt: false,
    })).toEqual([]);
  });

  it("keeps a correction reason and an optional paid-to UPI", () => {
    expect(correctionRequest("Wrong transfer", "")).toEqual({ reason: "Wrong transfer" });
    expect(correctionRequest("Wrong transfer", "Other@Bank")).toEqual({
      reason: "Wrong transfer",
      paidToUpi: "other@bank",
    });
    expect(correctionRequest("", "gym@upi")).toHaveProperty("error");
  });

  it("does not treat a screenshot, a mismatch, or an expired hold as paid", () => {
    expect(paymentRecordedNotice({ status: "payment_under_review", reviewState: "under_review" })).toMatch(/does not verify/);
    expect(paymentRecordedNotice({ status: "payment_mismatch", reviewState: "mismatch" })).toMatch(/not approved/);
    expect(paymentRecordedNotice({ status: "payment_verified", reviewState: "duplicate_payment" })).toMatch(/not replaced/);
    expect(expiredProofNotice("Reservation expired")).toMatch(/no reconciliation/);
    expect(expiredProofNotice("Payment is already under review")).toBeNull();
  });
});
