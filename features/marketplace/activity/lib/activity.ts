import {
  ROUTES,
  marketplaceCancellationPath,
  marketplacePaymentPath,
  marketplacePickupPath,
  marketplaceRequestPath,
} from "@/constants/routes";
import type { OwnerMarketplaceReport } from "@/features/marketplace/activity/types/marketplace-activity";

const KIND_LABELS: Record<string, string> = {
  product_request: "New product request",
  reservation: "New reservation",
  payment_proof: "New payment proof",
  payment_verified: "Payment verified",
  payment_rejected: "Payment rejected",
  pickup_pending: "Ready for pickup",
  cancellation_requested: "Cancellation requested",
  refund_pending: "Refund pending",
  complaint: "New complaint",
  stock_low: "Stock is low or out",
  subscription_expiring: "Marketplace access ends within 7 days",
};

export function notificationKindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? kind;
}

export function notificationDestination(input: {
  audience: string;
  entityType: string;
  entityId: string | null;
}): string | null {
  const id = input.entityId?.trim() ?? "";
  if (id.length === 0) {
    return null;
  }
  const admin = input.audience === "super_admin";
  if (input.entityType === "complaint") {
    return admin ? ROUTES.adminMarketplaceComplaints : ROUTES.ownerMarketplaceComplaints;
  }
  if (input.entityType === "subscription") {
    return admin ? ROUTES.adminMarketplaceAddon : ROUTES.ownerMarketplaceAddon;
  }
  if (input.entityType === "product") {
    return admin ? ROUTES.adminMarketplaceProducts : ROUTES.ownerMarketplaceProducts;
  }
  if (input.entityType === "inventory") {
    return admin ? ROUTES.adminMarketplaceProducts : ROUTES.ownerMarketplaceInventory;
  }
  if (input.entityType === "seller_profile") {
    return admin ? null : ROUTES.ownerMarketplaceSeller;
  }
  if (input.entityType === "product_request") {
    return marketplaceRequestPath(id);
  }
  if (input.entityType === "reservation" || input.entityType === "payment") {
    return marketplacePaymentPath(id);
  }
  if (input.entityType === "pickup") {
    return marketplacePickupPath(id);
  }
  if (input.entityType === "refund") {
    return marketplaceCancellationPath(id);
  }
  return null;
}

export function ownerCountHref(field: keyof Omit<OwnerMarketplaceReport, "generatedAt" | "money">): string {
  switch (field) {
    case "totalProducts":
    case "activeListings":
      return ROUTES.ownerMarketplaceProducts;
    case "outOfStockProducts":
      return ROUTES.ownerMarketplaceInventory;
    case "pendingReservations":
      return ROUTES.ownerMarketplaceReservations;
    case "proofsAwaitingVerification":
      return ROUTES.ownerMarketplacePayments;
    case "readyForPickup":
      return `${ROUTES.ownerMarketplacePickups}?view=awaiting`;
    case "completedPickups":
      return `${ROUTES.ownerMarketplacePickups}?view=completed`;
    case "cancellationRequests":
    case "refundsPending":
      return ROUTES.ownerMarketplaceCancellations;
    case "productRequests":
      return ROUTES.ownerMarketplaceRequests;
    case "complaintTickets":
      return ROUTES.ownerMarketplaceComplaints;
  }
}

export function adminCountHref(field: string): string | null {
  if (field === "marketplaceEnabledGyms" || field === "marketplaceSubscribers") {
    return ROUTES.adminMarketplaceGyms;
  }
  if (field === "activeProducts" || field === "suspendedProducts") {
    return ROUTES.adminMarketplaceProducts;
  }
  if (field === "pendingComplaints") {
    return ROUTES.adminMarketplaceComplaints;
  }
  return null;
}

export function jsonValueLines(value: unknown): { key: string; value: string }[] | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== "object" || Array.isArray(value)) {
    return [{ key: "Value", value: String(value) }];
  }
  return Object.entries(value).map(([key, item]) => ({
    key,
    value: item === null || item === undefined ? "null" : typeof item === "object" ? JSON.stringify(item) : String(item),
  }));
}
