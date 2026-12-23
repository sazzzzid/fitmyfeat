import { z } from "zod";
import { rupeesToPaise } from "@/lib/format";
import { imageKind } from "@/features/marketplace/seller";
import { isoFromDatetimeLocal } from "@/features/marketplace/payments";
import type {
  CancellationReason,
  CancellationStatus,
  ComplaintCategory,
  ComplaintStatus,
  ProductRequestBody,
  ProductRequestStatus,
  RefundMethod,
  RefundStatus,
  RefundUpdate,
} from "@/features/marketplace/support/types/marketplace-support";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const MAX_INT = 2_147_483_647;
export const SUPPORT_IMAGE_MESSAGE = "Image must be a JPG, PNG, or WebP up to 5 MB";
export const MAX_SUPPORT_IMAGES = 3;

const REQUEST_MOVES: Record<ProductRequestStatus, readonly ProductRequestStatus[]> = {
  submitted: ["in_review", "closed"],
  in_review: ["rejected", "not_available", "contact_member", "quoted", "product_available", "closed"],
  contact_member: ["in_review", "quoted", "product_available", "not_available", "rejected", "closed"],
  quoted: ["product_available", "not_available", "rejected", "closed"],
  product_available: ["closed"],
  rejected: ["closed"],
  not_available: ["product_available", "closed"],
  closed: [],
};

const CANCELLATION_MOVES: Record<CancellationStatus, readonly CancellationStatus[]> = {
  requested: ["in_review", "approved", "rejected"],
  in_review: ["approved", "rejected"],
  approved: [],
  rejected: [],
};

const REFUND_MOVES: Record<RefundStatus, readonly RefundStatus[]> = {
  requested: ["approved", "rejected", "failed"],
  approved: ["refund_pending", "failed"],
  refund_pending: ["refunded", "failed"],
  failed: ["refund_pending"],
  rejected: [],
  refunded: [],
};

const COMPLAINT_MOVES: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  submitted: ["investigating", "escalated"],
  investigating: ["escalated", "resolved"],
  escalated: ["investigating", "resolved"],
  resolved: ["closed"],
  closed: [],
};

export const REQUEST_STATUSES = Object.keys(REQUEST_MOVES) as ProductRequestStatus[];
export const CANCELLATION_REASONS: readonly { value: CancellationReason; label: string }[] = [
  { value: "member_changed_mind", label: "Member changed their mind" },
  { value: "cannot_visit", label: "Member cannot visit the gym" },
  { value: "no_longer_required", label: "Product no longer required" },
  { value: "product_not_available", label: "Product not available" },
  { value: "wrong_product", label: "Wrong product listed" },
  { value: "product_damaged", label: "Product damaged" },
  { value: "payment_issue", label: "Payment issue" },
  { value: "gym_cancelled", label: "Gym cancelled the reservation" },
  { value: "other", label: "Other" },
];
export const COMPLAINT_CATEGORIES: readonly { value: ComplaintCategory; label: string }[] = [
  { value: "payment_not_verified", label: "Payment not verified" },
  { value: "incorrect_recipient", label: "Incorrect recipient" },
  { value: "wrong_product", label: "Wrong product" },
  { value: "product_not_available", label: "Product not available" },
  { value: "quality_issue", label: "Quality issue" },
  { value: "damaged_product", label: "Damaged product" },
  { value: "refund_not_received", label: "Refund not received" },
  { value: "owner_not_responding", label: "Owner not responding" },
  { value: "description_mismatch", label: "Description mismatch" },
  { value: "other", label: "Other" },
];
export const REFUND_METHODS: readonly { value: RefundMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
];

export function requestStatusLabel(status: string): string {
  const labels: Record<ProductRequestStatus, string> = {
    submitted: "New request",
    in_review: "Owner review",
    rejected: "Rejected",
    not_available: "Not available",
    contact_member: "Contact member",
    quoted: "Quoted",
    product_available: "Product available",
    closed: "Closed",
  };
  return labels[status as ProductRequestStatus] ?? status;
}

export function cancellationStatusLabel(status: string): string {
  const labels: Record<CancellationStatus, string> = {
    requested: "Requested",
    in_review: "In review",
    approved: "Approved",
    rejected: "Rejected",
  };
  return labels[status as CancellationStatus] ?? status;
}

export function refundStatusLabel(status: string): string {
  const labels: Record<RefundStatus, string> = {
    requested: "Refund requested",
    approved: "Refund approved",
    rejected: "Refund rejected",
    refund_pending: "Refund pending",
    refunded: "Refunded",
    failed: "Refund failed",
  };
  return labels[status as RefundStatus] ?? status;
}

export function complaintStatusLabel(status: string): string {
  const labels: Record<ComplaintStatus, string> = {
    submitted: "Submitted",
    investigating: "Investigating",
    escalated: "Escalated",
    resolved: "Resolved",
    closed: "Closed",
  };
  return labels[status as ComplaintStatus] ?? status;
}

export function cancellationReasonLabel(reason: string): string {
  return CANCELLATION_REASONS.find((item) => item.value === reason)?.label ?? reason;
}

export function complaintCategoryLabel(category: string): string {
  return COMPLAINT_CATEGORIES.find((item) => item.value === category)?.label ?? category;
}

export function nextRequestStatuses(status: string): ProductRequestStatus[] {
  return [...(REQUEST_MOVES[status as ProductRequestStatus] ?? [])];
}

export function nextCancellationStatuses(status: string): CancellationStatus[] {
  return [...(CANCELLATION_MOVES[status as CancellationStatus] ?? [])];
}

export const NO_REFUND_NEEDED = "No payment was received, so no refund is needed.";
export const RESERVATION_NOT_CANCELLABLE = "Reservation cannot be cancelled";

const CLOSED_RESERVATIONS = new Set(["picked_up", "fulfilled", "cancelled", "expired"]);

/** Picked-up or closed reservations cannot be cancelled, so the cancellation cannot be approved. */
export function reservationClosedForCancellation(status: string | null | undefined): boolean {
  return typeof status === "string" && CLOSED_RESERVATIONS.has(status);
}

export function cancellationMoves(status: string, reservationStatus: string | null | undefined): CancellationStatus[] {
  const moves = nextCancellationStatuses(status);
  return reservationClosedForCancellation(reservationStatus) ? moves.filter((move) => move !== "approved") : moves;
}

/** An approved cancellation has a refund only when money was received. */
export function noRefundNeeded(cancellation: { status: string; refund: unknown }): boolean {
  return cancellation.status === "approved" && cancellation.refund === null;
}

export function nextRefundStatuses(status: string): RefundStatus[] {
  return [...(REFUND_MOVES[status as RefundStatus] ?? [])];
}

export function nextComplaintStatuses(status: string): ComplaintStatus[] {
  return [...(COMPLAINT_MOVES[status as ComplaintStatus] ?? [])];
}

export function requestReasonRequired(status: string): boolean {
  return status === "rejected" || status === "not_available" || status === "closed";
}

export function canLinkRequestProduct(status: string): boolean {
  return status === "product_available" || nextRequestStatuses(status).includes("product_available");
}

export function canAttachRefundScreenshot(status: string): boolean {
  return status !== "refunded" && status !== "rejected";
}

function text(value: string, min: number, max: number, empty: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < min) {
    return empty;
  }
  if (trimmed.length > max) {
    return `Use at most ${max} characters.`;
  }
  return null;
}

function issue(value: string, check: (value: string) => string | null, ctx: z.RefinementCtx): void {
  const message = check(value);
  if (message) {
    ctx.addIssue({ code: "custom", message });
  }
}

export const productRequestSchema = z.object({
  memberId: z.string().superRefine((value, ctx) => issue(value, (item) => (UUID.test(item.trim()) ? null : "Choose a member."), ctx)),
  productName: z.string().superRefine((value, ctx) => issue(value, (item) => text(item, 1, 120, "Enter a product name."), ctx)),
  brand: z.string().superRefine((value, ctx) => issue(value, (item) => text(item, 1, 80, "Enter a brand."), ctx)),
  description: z.string().superRefine((value, ctx) => issue(value, (item) => text(item, 1, 2000, "Enter a description."), ctx)),
  categoryLabel: z.string().superRefine((value, ctx) => issue(value, (item) => text(item, 1, 80, "Enter a category."), ctx)),
  variantLabel: z.string().superRefine((value, ctx) => issue(value, (item) => text(item, 1, 80, "Enter a variant."), ctx)),
  quantity: z.string().superRefine((value, ctx) => {
    if (!/^\d+$/.test(value.trim()) || Number(value) < 1 || Number(value) > 100) {
      ctx.addIssue({ code: "custom", message: "Quantity must be from 1 to 100." });
    }
  }),
  budgetRupees: z.string().superRefine((value, ctx) => {
    const amount = value.trim();
    if (amount.length === 0) {
      return;
    }
    if (!RUPEES.test(amount) || rupeesToPaise(amount) < 1 || rupeesToPaise(amount) > MAX_INT) {
      ctx.addIssue({ code: "custom", message: "Enter a budget in rupees, or leave it blank." });
    }
  }),
  note: z.string().superRefine((value, ctx) => {
    const note = value.trim();
    if (note.length > 500) {
      ctx.addIssue({ code: "custom", message: "Use at most 500 characters." });
    }
  }),
});

export function toProductRequest(values: z.infer<typeof productRequestSchema>): ProductRequestBody {
  const parsed = productRequestSchema.parse(values);
  const body: ProductRequestBody = {
    memberId: parsed.memberId.trim(),
    productName: parsed.productName.trim(),
    brand: parsed.brand.trim(),
    description: parsed.description.trim(),
    categoryLabel: parsed.categoryLabel.trim(),
    variantLabel: parsed.variantLabel.trim(),
    quantity: Number(parsed.quantity.trim()),
  };
  const budget = parsed.budgetRupees.trim();
  if (budget.length > 0) {
    body.budgetPaise = rupeesToPaise(budget);
  }
  const note = parsed.note.trim();
  if (note.length > 0) {
    body.note = note;
  }
  return body;
}

export function requestStatusBody(input: {
  from: string;
  status: string;
  reason: string;
  duplicateOfId: string;
}): { status: string; reason?: string; duplicateOfId?: string } | { error: string } {
  if (!nextRequestStatuses(input.from).includes(input.status as ProductRequestStatus)) {
    return { error: "Product request status cannot change that way" };
  }
  const reason = input.reason.trim();
  if (requestReasonRequired(input.status) && (reason.length < 1 || reason.length > 500)) {
    return { error: "A reason is required for this product request status" };
  }
  const duplicate = input.duplicateOfId.trim();
  if (duplicate.length > 0 && !UUID.test(duplicate)) {
    return { error: "Enter the id of the other request." };
  }
  return {
    status: input.status,
    ...(reason.length > 0 ? { reason } : {}),
    ...(duplicate.length > 0 ? { duplicateOfId: duplicate } : {}),
  };
}

export function toRefundUpdate(input: {
  status: string;
  confirmTransfer: boolean;
  amountRupees: string;
  method: string;
  transactionReference: string;
  refundedAtLocal: string;
  reason: string;
  note: string;
  maxPaise: number;
}): RefundUpdate | { error: string } {
  const status = input.status as RefundStatus;
  if (status === "rejected" || status === "failed") {
    const reason = input.reason.trim();
    if (reason.length < 1 || reason.length > 500) {
      return { error: "Enter a reason of 1 to 500 characters." };
    }
    return { status, reason };
  }
  if (status !== "refunded") {
    return { status };
  }
  if (!input.confirmTransfer) {
    return { error: "Refund must be confirmed after the transfer" };
  }
  const amount = input.amountRupees.trim();
  if (!RUPEES.test(amount)) {
    return { error: "Refund amount is not valid" };
  }
  const amountPaise = rupeesToPaise(amount);
  if (amountPaise < 1 || amountPaise > input.maxPaise) {
    return { error: "Refund amount is not valid" };
  }
  if (!REFUND_METHODS.some((item) => item.value === input.method)) {
    return { error: "Choose a method." };
  }
  const refundedAt = isoFromDatetimeLocal(input.refundedAtLocal);
  if (!refundedAt) {
    return { error: "Enter when the refund was transferred." };
  }
  const reference = input.transactionReference.trim();
  if (input.method === "upi" && reference.length < 6) {
    return { error: "Enter the UPI reference, at least 6 characters." };
  }
  const note = input.note.trim();
  return {
    status,
    confirmTransfer: true,
    amountPaise,
    method: input.method as RefundMethod,
    refundedAt,
    ...(reference.length > 0 ? { transactionReference: reference } : {}),
    ...(note.length > 0 ? { note } : {}),
  };
}

export function supportImageError(input: { size: number; type: string; bytes: Uint8Array | null }): string | null {
  if (input.type === "image/gif" || input.size < 1 || input.size > 5_000_000) {
    return SUPPORT_IMAGE_MESSAGE;
  }
  if (input.type !== "" && input.type !== "image/jpeg" && input.type !== "image/png" && input.type !== "image/webp") {
    return SUPPORT_IMAGE_MESSAGE;
  }
  if (input.bytes === null || imageKind(input.bytes) === null) {
    return SUPPORT_IMAGE_MESSAGE;
  }
  return null;
}

export async function readSupportImageError(file: File): Promise<string | null> {
  if (file.type === "image/gif" || file.size < 1 || file.size > 5_000_000) {
    return SUPPORT_IMAGE_MESSAGE;
  }
  if (file.type !== "" && file.type !== "image/jpeg" && file.type !== "image/png" && file.type !== "image/webp") {
    return SUPPORT_IMAGE_MESSAGE;
  }
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  return supportImageError({ size: file.size, type: file.type, bytes });
}

export function isUuid(value: string): boolean {
  return UUID.test(value.trim());
}
