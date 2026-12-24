import { describe, expect, it } from "vitest";
import { adminCountHref, jsonValueLines, notificationDestination, notificationKindLabel, ownerCountHref } from "@/features/marketplace/activity/lib/activity";
import { ROUTES } from "@/constants/routes";

describe("marketplace activity", () => {
  it("labels notification kinds and does not treat expiry as a member message", () => {
    expect(notificationKindLabel("subscription_expiring")).toBe("Marketplace access ends within 7 days");
    expect(notificationKindLabel("payment_proof")).toBe("New payment proof");
    expect(notificationKindLabel("unknown_kind")).toBe("unknown_kind");
  });

  it("opens the existing screen and stays put when the entity id is missing", () => {
    expect(notificationDestination({ audience: "owner", entityType: "product_request", entityId: "req-1" })).toBe(
      `${ROUTES.ownerMarketplaceRequests}/req-1`,
    );
    expect(notificationDestination({ audience: "owner", entityType: "payment", entityId: "res-1" })).toBe(
      `${ROUTES.ownerMarketplacePayments}/res-1`,
    );
    expect(notificationDestination({ audience: "owner", entityType: "refund", entityId: "can-1" })).toBe(
      `${ROUTES.ownerMarketplaceCancellations}/can-1`,
    );
    expect(notificationDestination({ audience: "super_admin", entityType: "complaint", entityId: "cmp-1" })).toBe(
      ROUTES.adminMarketplaceComplaints,
    );
    expect(notificationDestination({ audience: "owner", entityType: "subscription", entityId: "sub-1" })).toBe(
      ROUTES.ownerMarketplaceAddon,
    );
    expect(notificationDestination({ audience: "owner", entityType: "subscription", entityId: null })).toBeNull();
    expect(notificationDestination({ audience: "owner", entityType: "reservation", entityId: null })).toBeNull();
    expect(notificationDestination({ audience: "owner", entityType: "marketplace", entityId: "x" })).toBeNull();
  });

  it("links owner counts to existing queues and leaves admin reservation totals without a list", () => {
    expect(ownerCountHref("proofsAwaitingVerification")).toBe(ROUTES.ownerMarketplacePayments);
    expect(ownerCountHref("readyForPickup")).toBe(`${ROUTES.ownerMarketplacePickups}?view=awaiting`);
    expect(ownerCountHref("completedPickups")).toBe(`${ROUTES.ownerMarketplacePickups}?view=completed`);
    expect(adminCountHref("pendingComplaints")).toBe(ROUTES.adminMarketplaceComplaints);
    expect(adminCountHref("totalReservations")).toBeNull();
    expect(adminCountHref("productRequests")).toBeNull();
  });

  it("renders audit values as fields and keeps a null value visible as empty", () => {
    expect(jsonValueLines(null)).toBeNull();
    expect(jsonValueLines({ status: "paid", advanceAmount: 1000 })).toEqual([
      { key: "status", value: "paid" },
      { key: "advanceAmount", value: "1000" },
    ]);
  });
});
