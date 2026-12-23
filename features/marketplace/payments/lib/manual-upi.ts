import { z } from "zod";
import { paiseToRupees, rupeesToPaise } from "@/lib/format";
import { API_MESSAGES } from "@/constants/api-messages";
import { imageKind } from "@/features/marketplace/seller";
import type { ManualUpiSubmission } from "@/features/marketplace/payments/types/marketplace-payment";

const UPI_HANDLE = /^[a-z0-9.\-_]{2,256}@[a-z]{2,64}$/;
const UTR_PATTERN = /^[A-Za-z0-9]{6,35}$/;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,80}$/;
const MAX_INT = 2_147_483_647;
const FUTURE_SKEW_MS = 5 * 60 * 1000;

export const MAX_PAYMENT_SCREENSHOT_BYTES = 5_000_000;
export const PAYMENT_SCREENSHOT_MESSAGE =
  "Payment screenshot must be a JPG, PNG, or WebP image up to 5 MB";

const OPEN_PAYMENT_REVIEWS = ["payment_under_review", "payment_mismatch", "reconciliation_required"] as const;

export interface UpiPaymentValues {
  amountRupees: string;
  paidAtLocal: string;
  payerUpi: string;
  paidToUpi: string;
  utr: string;
  comment: string;
}

export interface StoredPaymentKey {
  key: string;
  anchor: string;
}

export interface PaymentWarning {
  id: string;
  message: string;
}

function addIssue(value: string, check: (value: string) => string | null, ctx: z.RefinementCtx): void {
  const message = check(value);
  if (message) {
    ctx.addIssue({ code: "custom", message });
  }
}

export const upiPaymentSchema = z.object({
  amountRupees: z.string().superRefine((value, ctx) => addIssue(value, amountPaiseError, ctx)),
  paidAtLocal: z.string().superRefine((value, ctx) => addIssue(value, paidAtError, ctx)),
  payerUpi: z.string().superRefine((value, ctx) => addIssue(value, upiHandleError, ctx)),
  paidToUpi: z.string().superRefine((value, ctx) => addIssue(value, upiHandleError, ctx)),
  utr: z.string().superRefine((value, ctx) => addIssue(value, utrError, ctx)),
  comment: z.string().superRefine((value, ctx) => addIssue(value, commentError, ctx)),
});

export const paymentNoteSchema = z.object({
  note: z.string().superRefine((value, ctx) => {
    const text = value.trim();
    if (text.length < 1 || text.length > 500) {
      ctx.addIssue({ code: "custom", message: "Enter a note of 1 to 500 characters." });
    }
  }),
});

export const correctionSchema = z.object({
  reason: z.string().superRefine((value, ctx) => {
    const text = value.trim();
    if (text.length < 1 || text.length > 500) {
      ctx.addIssue({ code: "custom", message: "Enter a reason of 1 to 500 characters." });
    }
  }),
  paidToUpi: z.string().superRefine((value, ctx) => {
    const message = optionalUpiError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
});

export function normalizeUpi(value: string): string {
  return value.trim().toLowerCase();
}

export function upiHandleError(value: string): string | null {
  if (!UPI_HANDLE.test(normalizeUpi(value))) {
    return "Enter a UPI ID like name@bank.";
  }
  return null;
}

export function amountPaiseError(rupees: string): string | null {
  const amount = rupees.trim();
  if (!RUPEES.test(amount)) {
    return "Enter the amount in rupees, with up to 2 decimals.";
  }
  const paise = rupeesToPaise(amount);
  if (!Number.isInteger(paise) || paise < 1 || paise > MAX_INT) {
    return "Enter an amount of at least ₹0.01.";
  }
  return null;
}

export function paidAtError(value: string, now = Date.now()): string | null {
  const text = value.trim();
  if (text.length === 0) {
    return "Enter the date and time the member paid.";
  }
  const paidAt = new Date(text);
  if (Number.isNaN(paidAt.getTime())) {
    return "Enter the date and time the member paid.";
  }
  if (paidAt.getTime() > now + FUTURE_SKEW_MS) {
    return "Payment time cannot be more than 5 minutes in the future.";
  }
  return null;
}

/** Blank is allowed. The UPI app does not always show a UTR. */
export function utrError(value: string): string | null {
  const text = value.trim();
  if (text.length === 0) {
    return null;
  }
  if (!UTR_PATTERN.test(text)) {
    return "UTR must be 6 to 35 letters or digits, or left blank.";
  }
  return null;
}

export function commentError(value: string): string | null {
  const text = value.trim();
  if (text.length === 0) {
    return null;
  }
  if (text.length > 500) {
    return "Comment must be 500 characters or fewer.";
  }
  return null;
}

export function idempotencyKeyError(value: string): string | null {
  if (!IDEMPOTENCY_KEY.test(value)) {
    return "The submission key is not valid. Reload this form.";
  }
  return null;
}

export function optionalUpiError(value: string): string | null {
  if (value.trim().length === 0) {
    return null;
  }
  return upiHandleError(value);
}

export function paymentIdempotencyKey(): string {
  return `pay${globalThis.crypto.randomUUID().replaceAll("-", "")}`.slice(0, 80);
}

export function paymentKeyAnchor(status: string, latestAttemptId: string | null): string {
  if (status === "payment_rejected") {
    return `rejected:${latestAttemptId ?? "none"}`;
  }
  return "open";
}

/** Reuse the key for the same attempt. A rejection starts a new attempt, so it gets a new key. */
export function resolvePaymentKey(
  stored: StoredPaymentKey | null,
  anchor: string,
  mint: () => string,
): StoredPaymentKey {
  if (stored && stored.anchor === anchor && idempotencyKeyError(stored.key) === null) {
    return stored;
  }
  return { key: mint(), anchor };
}

const PAYMENT_KEY_PREFIX = "fitmyfeat.upi-payment.";

export function readStoredPaymentKey(reservationId: string): StoredPaymentKey | null {
  if (typeof sessionStorage === "undefined") {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(`${PAYMENT_KEY_PREFIX}${reservationId}`);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const key = "key" in parsed ? parsed.key : null;
    const anchor = "anchor" in parsed ? parsed.anchor : null;
    if (typeof key !== "string" || typeof anchor !== "string") {
      return null;
    }
    return { key, anchor };
  } catch {
    return null;
  }
}

export function writeStoredPaymentKey(reservationId: string, stored: StoredPaymentKey): void {
  if (typeof sessionStorage === "undefined") {
    return;
  }
  try {
    sessionStorage.setItem(`${PAYMENT_KEY_PREFIX}${reservationId}`, JSON.stringify(stored));
  } catch {
    // The form keeps the key in memory when storage is blocked.
  }
}

export function datetimeLocalValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isoFromDatetimeLocal(value: string): string | null {
  const date = new Date(value.trim());
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

export function defaultAmountRupees(advancePaise: number): string {
  if (!Number.isInteger(advancePaise) || advancePaise < 1) {
    return "";
  }
  return paiseToRupees(advancePaise);
}

export function toManualUpiSubmission(values: UpiPaymentValues, idempotencyKey: string): ManualUpiSubmission {
  const problems = [
    idempotencyKeyError(idempotencyKey),
    amountPaiseError(values.amountRupees),
    paidAtError(values.paidAtLocal),
    upiHandleError(values.payerUpi),
    upiHandleError(values.paidToUpi),
    utrError(values.utr),
    commentError(values.comment),
  ].filter((item): item is string => item !== null);
  if (problems.length > 0) {
    throw new Error(problems[0]);
  }
  const paidAt = isoFromDatetimeLocal(values.paidAtLocal);
  if (!paidAt) {
    throw new Error("Enter the date and time the member paid.");
  }
  const submission: ManualUpiSubmission = {
    amountPaise: rupeesToPaise(values.amountRupees.trim()),
    paidAt,
    payerUpi: normalizeUpi(values.payerUpi),
    paidToUpi: normalizeUpi(values.paidToUpi),
    idempotencyKey,
  };
  const utr = values.utr.trim();
  if (utr.length > 0) {
    submission.utr = utr;
  }
  const comment = values.comment.trim();
  if (comment.length > 0) {
    submission.comment = comment;
  }
  return submission;
}

export function screenshotError(input: { size: number; type: string; bytes: Uint8Array | null }): string | null {
  if (input.type === "image/gif" || input.size < 1 || input.size > MAX_PAYMENT_SCREENSHOT_BYTES) {
    return PAYMENT_SCREENSHOT_MESSAGE;
  }
  if (input.type !== "" && input.type !== "image/jpeg" && input.type !== "image/png" && input.type !== "image/webp") {
    return PAYMENT_SCREENSHOT_MESSAGE;
  }
  if (input.bytes === null || imageKind(input.bytes) === null) {
    return PAYMENT_SCREENSHOT_MESSAGE;
  }
  return null;
}

export async function readScreenshotError(file: File): Promise<string | null> {
  if (file.type === "image/gif" || file.size < 1 || file.size > MAX_PAYMENT_SCREENSHOT_BYTES) {
    return PAYMENT_SCREENSHOT_MESSAGE;
  }
  if (file.type !== "" && file.type !== "image/jpeg" && file.type !== "image/png" && file.type !== "image/webp") {
    return PAYMENT_SCREENSHOT_MESSAGE;
  }
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  return screenshotError({ size: file.size, type: file.type, bytes });
}

export function deadlineStillOpen(deadline: string | null, now = Date.now()): boolean {
  if (deadline === null || deadline.length === 0) {
    return true;
  }
  const time = new Date(deadline).getTime();
  if (Number.isNaN(time)) {
    return false;
  }
  return time > now;
}

export function canRecordUpiPayment(input: {
  status: string;
  paymentMethod: string | null | undefined;
  deadline: string | null;
  now?: number;
}): boolean {
  if ((input.paymentMethod ?? "recorded") !== "upi") {
    return false;
  }
  const now = input.now ?? Date.now();
  if (input.status === "awaiting_payment" || input.status === "reserved") {
    return true;
  }
  if (input.status === "payment_rejected") {
    return deadlineStillOpen(input.deadline, now);
  }
  return false;
}

export function isOpenPaymentReview(status: string): boolean {
  return (OPEN_PAYMENT_REVIEWS as readonly string[]).includes(status);
}

/**
 * Credited stays disabled until the owner can honestly match the bank credit.
 * Escalation does not enable or block it.
 */
export function creditedBlockReason(input: {
  status: string;
  amountMatches: boolean;
  paidToUpi: string | null;
  upiId: string | null;
  duplicateUtr: boolean;
}): string | null {
  if (input.status !== "payment_under_review") {
    return "Credited is only available while the payment is under review.";
  }
  if (!input.amountMatches) {
    return "The reported amount is not the advance.";
  }
  if (!input.upiId || input.paidToUpi !== input.upiId) {
    return "Payment was not received in the configured UPI account.";
  }
  if (input.duplicateUtr) {
    return "UTR is already used by another successful payment.";
  }
  return null;
}

export function reviewActions(status: string): {
  bank: boolean;
  reject: boolean;
  correct: boolean;
  ready: boolean;
  pickup: boolean;
} {
  return {
    bank: status === "payment_under_review",
    reject: isOpenPaymentReview(status),
    correct: status === "payment_verified",
    ready: status === "payment_verified",
    pickup: status === "ready_for_pickup" || status === "paid",
  };
}

export function showsInternalNotes(status: string): boolean {
  return status !== "awaiting_payment" && status !== "reserved" && status !== "payment_rejected";
}

export function paymentLinkLabel(status: string): string | null {
  if (status === "awaiting_payment" || status === "reserved" || status === "payment_rejected") {
    return "Record payment";
  }
  if (isOpenPaymentReview(status)) {
    return "Review payment";
  }
  if (
    status === "payment_verified" ||
    status === "paid" ||
    status === "ready_for_pickup" ||
    status === "picked_up" ||
    status === "fulfilled"
  ) {
    return "Payment record";
  }
  return null;
}

export function paymentWarnings(input: {
  duplicateUtr: boolean;
  duplicateScreenshot: boolean;
  utrMissing: boolean;
  amountMatches: boolean;
  hasAttempt: boolean;
}): PaymentWarning[] {
  const warnings: PaymentWarning[] = [];
  if (!input.hasAttempt) {
    return warnings;
  }
  if (input.duplicateUtr) {
    warnings.push({
      id: "duplicate-utr",
      message: "This UTR is already on another payment. That does not approve it.",
    });
  }
  if (input.duplicateScreenshot) {
    warnings.push({
      id: "duplicate-screenshot",
      message: "This screenshot matches another payment. A screenshot does not show that the money arrived.",
    });
  }
  if (input.utrMissing) {
    warnings.push({ id: "utr-missing", message: "No UTR was recorded." });
  }
  if (!input.amountMatches) {
    warnings.push({ id: "amount", message: "The reported amount is not the advance." });
  }
  return warnings;
}

export function paymentRecordedNotice(input: { status: string; reviewState: string | null }): string {
  if (input.reviewState === "duplicate_payment") {
    return "Duplicate payment recorded. The fulfilment was not replaced. This is not verified.";
  }
  if (input.status === "payment_mismatch") {
    return "The amount does not match the advance. This is not approved.";
  }
  if (input.status === "reconciliation_required") {
    return "The destination account differs. This is not approved.";
  }
  if (input.status === "payment_under_review") {
    return "Recorded. Wait for the bank check. A screenshot does not verify the payment.";
  }
  return "Payment recorded. A screenshot does not verify the payment.";
}

export function expiredProofNotice(message: string): string | null {
  if (message !== API_MESSAGES.reservationExpired) {
    return null;
  }
  return "Reservation expired. No proof was stored and no reconciliation case was opened.";
}

export function reviewStateLabel(state: string | null): string {
  switch (state) {
    case "under_review":
      return "Under review";
    case "mismatch":
      return "Amount mismatch";
    case "reconciliation":
      return "Reconciliation";
    case "duplicate_payment":
      return "Duplicate payment";
    case "rejected":
      return "Rejected";
    case "approved":
      return "Approved";
    default:
      return state ?? "No review";
  }
}

export function bankStatusLabel(status: string | null): string | null {
  if (status === "credited") {
    return "Credited";
  }
  if (status === "pending") {
    return "Pending";
  }
  if (status === "failed") {
    return "Failed";
  }
  return status;
}

export function reconciliationKindCopy(kind: string): string {
  switch (kind) {
    case "wrong_account":
      return "The destination account is wrong.";
    case "duplicate_payment":
      return "A second credit was recorded. The fulfilment was not replaced.";
    case "mistaken_approval":
      return "An approval was corrected.";
    default:
      return kind;
  }
}

export function correctionRequest(
  reason: string,
  paidToUpi: string,
): { reason: string; paidToUpi?: string } | { error: string } {
  const text = reason.trim();
  if (text.length < 1 || text.length > 500) {
    return { error: "Enter a reason of 1 to 500 characters." };
  }
  const upiError = optionalUpiError(paidToUpi);
  if (upiError) {
    return { error: upiError };
  }
  const upi = normalizeUpi(paidToUpi);
  return upi.length > 0 ? { reason: text, paidToUpi: upi } : { reason: text };
}
