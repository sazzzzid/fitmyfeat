import { z } from "zod";
import { rupeesToPaise } from "@/lib/format";
import type {
  BalancePaymentRequest,
  CounterMethod,
  HandoverRequest,
  PickupView,
} from "@/features/marketplace/pickups/types/marketplace-pickup";

const METHODS = ["cash", "upi", "card", "other"] as const;
const SIGNED_RUPEES = /^-?\d+(\.\d{1,2})?$/;
const POSITIVE_RUPEES = /^\d+(\.\d{1,2})?$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,80}$/;
const MAX_INT = 2_147_483_647;

export const COUNTER_METHODS: readonly { value: CounterMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
];

export const PICKUP_VIEWS: readonly { value: PickupView; label: string }[] = [
  { value: "awaiting", label: "At the counter" },
  { value: "confirmed", label: "Verified" },
  { value: "completed", label: "Picked up" },
];

export function counterIdempotencyKey(prefix: string): string {
  return `${prefix}${globalThis.crypto.randomUUID().replaceAll("-", "")}`.slice(0, 80);
}

export function idempotencyKeyError(value: string): string | null {
  if (!IDEMPOTENCY_KEY.test(value)) {
    return "The submission key is not valid. Reload this form.";
  }
  return null;
}

export function counterMethodLabel(method: string): string {
  return COUNTER_METHODS.find((item) => item.value === method)?.label ?? method;
}

export function counterKindLabel(kind: string): string {
  if (kind === "advance") {
    return "Advance";
  }
  if (kind === "balance") {
    return "Balance";
  }
  return kind;
}

export function membershipCounterLabel(status: string): string {
  if (status === "active") {
    return "Active";
  }
  if (status === "expiringSoon") {
    return "Expiring Soon";
  }
  if (status === "frozen") {
    return "Frozen";
  }
  if (status === "expired") {
    return "Expired";
  }
  if (status === "none") {
    return "No membership";
  }
  return status;
}

export function collectedByLabel(collectedBy: string | null): string {
  if (collectedBy === "member") {
    return "Member";
  }
  return collectedBy ?? "Not recorded";
}

export function canMarkReady(status: string): boolean {
  return status === "payment_verified" || status === "paid";
}

export function canRecordBalance(status: string): boolean {
  return status === "ready_for_pickup";
}

export function counterLinkLabel(status: string): string | null {
  if (canMarkReady(status)) {
    return "Prepare pickup";
  }
  if (status === "ready_for_pickup") {
    return "Counter";
  }
  if (status === "picked_up" || status === "fulfilled") {
    return "Receipt";
  }
  return null;
}

export function counterWarnings(input: {
  membershipStatus: string;
  branchChanged: boolean;
  branchName: string | null;
  memberBranchName: string | null;
}): string[] {
  const warnings: string[] = [];
  if (input.membershipStatus === "expiringSoon") {
    warnings.push("Membership is expiring soon. Pickup is still allowed.");
  }
  if (input.membershipStatus === "expired") {
    warnings.push("Membership is expired. Pickup is still allowed.");
  }
  if (input.membershipStatus === "frozen") {
    warnings.push("Membership is frozen. Pickup is still allowed.");
  }
  if (input.branchChanged) {
    warnings.push(
      `The member's branch is ${input.memberBranchName ?? "a different branch"}. Pickup stays at ${input.branchName ?? "the reservation branch"}.`,
    );
  }
  return warnings;
}

export function adjustmentPaiseError(rupees: string): string | null {
  const text = rupees.trim();
  if (!SIGNED_RUPEES.test(text)) {
    return "Enter a non-zero amount in rupees, with up to 2 decimals.";
  }
  const negative = text.startsWith("-");
  const digits = negative ? text.slice(1) : text;
  const paise = rupeesToPaise(digits);
  if (!Number.isInteger(paise) || paise < 1 || paise > MAX_INT) {
    return "Enter a non-zero amount in rupees, with up to 2 decimals.";
  }
  return null;
}

export function toAdjustmentPaise(rupees: string): number {
  const problem = adjustmentPaiseError(rupees);
  if (problem) {
    throw new Error(problem);
  }
  const text = rupees.trim();
  const negative = text.startsWith("-");
  const paise = rupeesToPaise(negative ? text.slice(1) : text);
  return negative ? -paise : paise;
}

export function balanceAmountError(rupees: string): string | null {
  const text = rupees.trim();
  if (!POSITIVE_RUPEES.test(text)) {
    return "Enter the amount in rupees, with up to 2 decimals.";
  }
  const paise = rupeesToPaise(text);
  if (!Number.isInteger(paise) || paise < 1 || paise > MAX_INT) {
    return "Enter an amount of at least ₹0.01.";
  }
  return null;
}

export function noteError(value: string): string | null {
  const text = value.trim();
  if (text.length === 0) {
    return null;
  }
  if (text.length > 500) {
    return "Note must be 500 characters or fewer.";
  }
  return null;
}

export function reasonError(value: string): string | null {
  const text = value.trim();
  if (text.length < 1 || text.length > 500) {
    return "Enter a reason of 1 to 500 characters.";
  }
  return null;
}

function issue(value: string, check: (value: string) => string | null, ctx: z.RefinementCtx): void {
  const message = check(value);
  if (message) {
    ctx.addIssue({ code: "custom", message });
  }
}

export const adjustmentSchema = z.object({
  amountRupees: z.string().superRefine((value, ctx) => issue(value, adjustmentPaiseError, ctx)),
  reason: z.string().superRefine((value, ctx) => issue(value, reasonError, ctx)),
});

export const balancePaymentSchema = z.object({
  amountRupees: z.string().superRefine((value, ctx) => issue(value, balanceAmountError, ctx)),
  note: z.string().superRefine((value, ctx) => issue(value, noteError, ctx)),
});

export function toBalancePayment(
  values: { amountRupees: string; method: string; note: string },
  idempotencyKey: string,
): BalancePaymentRequest {
  const problems = [
    idempotencyKeyError(idempotencyKey),
    balanceAmountError(values.amountRupees),
    METHODS.includes(values.method as CounterMethod) ? null : "Choose a method.",
    noteError(values.note),
  ].filter((item): item is string => item !== null);
  if (problems.length > 0) {
    throw new Error(problems[0]);
  }
  const body: BalancePaymentRequest = {
    amountPaise: rupeesToPaise(values.amountRupees.trim()),
    method: values.method as CounterMethod,
    idempotencyKey,
  };
  const note = values.note.trim();
  if (note.length > 0) {
    body.note = note;
  }
  return body;
}

export function toHandoverRequest(input: {
  memberConfirmed: boolean;
  collectorName: string;
  confirmed: boolean;
  idempotencyKey: string;
}): HandoverRequest | { error: string } {
  if (!input.confirmed) {
    return { error: "Product handover must be confirmed" };
  }
  const keyError = idempotencyKeyError(input.idempotencyKey);
  if (keyError) {
    return { error: keyError };
  }
  if (input.memberConfirmed) {
    return { confirm: true, memberConfirmed: true, idempotencyKey: input.idempotencyKey };
  }
  const name = input.collectorName.trim();
  if (name.length < 1 || name.length > 80) {
    return { error: "Collector name is required" };
  }
  return {
    confirm: true,
    memberConfirmed: false,
    collectorName: name,
    idempotencyKey: input.idempotencyKey,
  };
}

export function searchInputError(reservationNumber: string, member: string): string | null {
  const number = reservationNumber.trim();
  const person = member.trim();
  if (number.length === 0 && person.length === 0) {
    return "Enter a reservation number or a member name or contact.";
  }
  if (number.length > 0 && (number.length < 4 || number.length > 40)) {
    return "Reservation number must be 4 to 40 characters.";
  }
  if (person.length > 0 && (person.length < 2 || person.length > 80)) {
    return "Member search must be 2 to 80 characters.";
  }
  return null;
}

export function searchParams(
  reservationNumber: string,
  member: string,
): { reservationNumber?: string; member?: string } | { error: string } {
  const problem = searchInputError(reservationNumber, member);
  if (problem) {
    return { error: problem };
  }
  const number = reservationNumber.trim();
  const person = member.trim();
  return {
    ...(number.length > 0 ? { reservationNumber: number } : {}),
    ...(person.length > 0 ? { member: person } : {}),
  };
}

export function emptyPickupCopy(view: PickupView): string {
  if (view === "confirmed") {
    return "No verified reservations are waiting to be marked ready.";
  }
  if (view === "completed") {
    return "No pickups have been completed.";
  }
  return "No reservations are waiting at the counter.";
}

export function pickupViewFromQuery(value: string | null): PickupView {
  if (value === "confirmed" || value === "awaiting" || value === "completed") {
    return value;
  }
  return "awaiting";
}

const CANCELLABLE = new Set([
  "reserved",
  "paid",
  "awaiting_payment",
  "payment_under_review",
  "payment_verified",
  "ready_for_pickup",
  "payment_rejected",
  "payment_mismatch",
  "reconciliation_required",
]);

export function canCancelReservation(status: string): boolean {
  return CANCELLABLE.has(status);
}
