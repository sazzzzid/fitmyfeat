import { describe, expect, it } from "vitest";
import {
  canAttachRefundScreenshot,
  canLinkRequestProduct,
  nextComplaintStatuses,
  nextRequestStatuses,
  requestStatusBody,
  toProductRequest,
  toRefundUpdate,
  cancellationMoves,
  noRefundNeeded,
  reservationClosedForCancellation,
} from "@/features/marketplace/support/lib/support";

const memberId = "11111111-1111-4111-8111-111111111111";

describe("marketplace support", () => {
  it("records a product request in paise and omits a blank budget and note", () => {
    const body = toProductRequest({
      memberId,
      productName: "Shaker",
      brand: "Fit",
      description: "Clear bottle",
      categoryLabel: "Bottles",
      variantLabel: "700 ml",
      quantity: "1",
      budgetRupees: "1500",
      note: "  ",
    });
    expect(body.budgetPaise).toBe(150000);
    expect(body.quantity).toBe(1);
    expect(body).not.toHaveProperty("note");
  });

  it("only offers legal request moves and requires a reason to close", () => {
    expect(nextRequestStatuses("submitted")).toEqual(["in_review", "closed"]);
    expect(nextRequestStatuses("closed")).toEqual([]);
    expect(requestStatusBody({ from: "submitted", status: "quoted", reason: "", duplicateOfId: "" })).toEqual({
      error: "Product request status cannot change that way",
    });
    expect(requestStatusBody({ from: "submitted", status: "closed", reason: "", duplicateOfId: "" })).toEqual({
      error: "A reason is required for this product request status",
    });
    expect(requestStatusBody({
      from: "in_review",
      status: "closed",
      reason: "Duplicate",
      duplicateOfId: memberId,
    })).toEqual({ status: "closed", reason: "Duplicate", duplicateOfId: memberId });
    expect(canLinkRequestProduct("quoted")).toBe(true);
    expect(canLinkRequestProduct("submitted")).toBe(false);
  });

  it("does not mark a refund transferred unless the owner confirms it", () => {
    expect(toRefundUpdate({
      status: "refunded",
      confirmTransfer: false,
      amountRupees: "100",
      method: "cash",
      transactionReference: "",
      refundedAtLocal: "2026-08-14T10:30",
      reason: "",
      note: "",
      maxPaise: 10000,
    })).toEqual({ error: "Refund must be confirmed after the transfer" });
    const refunded = toRefundUpdate({
      status: "refunded",
      confirmTransfer: true,
      amountRupees: "100",
      method: "upi",
      transactionReference: "UTR123",
      refundedAtLocal: "2026-08-14T10:30",
      reason: "",
      note: "",
      maxPaise: 10000,
    });
    expect(refunded).toMatchObject({ status: "refunded", confirmTransfer: true, amountPaise: 10000, method: "upi", transactionReference: "UTR123" });
    expect(toRefundUpdate({
      status: "refunded",
      confirmTransfer: true,
      amountRupees: "200",
      method: "cash",
      transactionReference: "",
      refundedAtLocal: "2026-08-14T10:30",
      reason: "",
      note: "",
      maxPaise: 10000,
    })).toEqual({ error: "Refund amount is not valid" });
    expect(canAttachRefundScreenshot("refund_pending")).toBe(true);
    expect(canAttachRefundScreenshot("refunded")).toBe(false);
    expect(nextComplaintStatuses("submitted")).toEqual(["investigating", "escalated"]);
    expect(nextComplaintStatuses("resolved")).toEqual(["closed"]);
  });

  it("does not offer approval once the reservation is picked up or closed", () => {
    for (const status of ["picked_up", "fulfilled", "cancelled", "expired"]) {
      expect(reservationClosedForCancellation(status)).toBe(true);
      expect(cancellationMoves("requested", status)).toEqual(["in_review", "rejected"]);
    }
    expect(reservationClosedForCancellation("payment_verified")).toBe(false);
    expect(reservationClosedForCancellation(undefined)).toBe(false);
    expect(cancellationMoves("requested", "awaiting_payment")).toEqual(["in_review", "approved", "rejected"]);
  });

  it("says no refund is needed only for an approved cancellation without one", () => {
    expect(noRefundNeeded({ status: "approved", refund: null })).toBe(true);
    expect(noRefundNeeded({ status: "approved", refund: { status: "requested" } })).toBe(false);
    expect(noRefundNeeded({ status: "requested", refund: null })).toBe(false);
  });
});
