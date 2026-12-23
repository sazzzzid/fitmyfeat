import type { MarketplaceReservationStatus, ProductVariant } from "@/features/marketplace/shared";
import type { Member } from "@/features/members";

export const RESERVATION_TERMS =
  "The advance is part of the product total and is not an extra fee. It is due before the payment deadline. The remaining amount is due at pickup.";

const OPEN_LIST: ReadonlySet<MarketplaceReservationStatus> = new Set([
  "awaiting_payment",
  "payment_under_review",
  "payment_verified",
  "ready_for_pickup",
  "payment_rejected",
  "payment_mismatch",
  "reconciliation_required",
  "reserved",
  "paid",
]);

export function reservingMembers(members: readonly Member[]): Member[] {
  return members.filter((member) => member.accountStatus === "active" && member.leftAt === null);
}

export function reservationKey(): string {
  return `rsv${globalThis.crypto.randomUUID().replaceAll("-", "")}`.slice(0, 80);
}

export function matchingVariant(
  variants: readonly ProductVariant[],
  selected: string,
): ProductVariant | null | { error: string } {
  if (variants.length === 0) {
    return null;
  }
  const variant = variants.find((item) => `${item.name}:${item.value}` === selected);
  return variant ?? { error: "Choose a variant." };
}

export type ReservationDecision = "ready" | "cancel";

/** Payment review stays on the payment screen. Pickup stays on the counter. */
export function reservationDecisions(status: MarketplaceReservationStatus): ReservationDecision[] {
  if (status === "payment_verified") {
    return ["ready", "cancel"];
  }
  if (
    status === "awaiting_payment" ||
    status === "reserved" ||
    status === "payment_under_review" ||
    status === "payment_mismatch" ||
    status === "payment_rejected" ||
    status === "reconciliation_required" ||
    status === "ready_for_pickup" ||
    status === "paid"
  ) {
    return ["cancel"];
  }
  return [];
}

export function reservationStatusLabel(status: MarketplaceReservationStatus): string {
  const labels: Record<MarketplaceReservationStatus, string> = {
    awaiting_payment: "Awaiting payment",
    payment_under_review: "Payment under review",
    payment_verified: "Payment verified",
    ready_for_pickup: "Ready for pickup",
    picked_up: "Picked up",
    cancelled: "Cancelled",
    expired: "Expired",
    payment_rejected: "Payment rejected",
    payment_mismatch: "Payment mismatch",
    reconciliation_required: "Reconciliation required",
    reserved: "Reserved",
    paid: "Paid",
    fulfilled: "Fulfilled",
  };
  return labels[status];
}

export function showsInOpenList(status: MarketplaceReservationStatus): boolean {
  return OPEN_LIST.has(status);
}

export function stockCovers(available: number | undefined, quantity: number): boolean {
  return available !== undefined && available >= quantity;
}

export function quoteVariantBody(variant: ProductVariant | null): { variant: ProductVariant } | Record<string, never> {
  return variant === null ? {} : { variant };
}
