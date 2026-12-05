import type { InventoryAdjustmentBody, InventoryProduct, OwnerStockAction } from "@/types/marketplace-inventory";

export const HOLD_MS = 30 * 60 * 1000;

export const OWNER_STOCK_ACTIONS = ["purchase", "damaged", "expired", "correction", "adjustment"] as const satisfies readonly OwnerStockAction[];

const ABSOLUTE_ACTIONS = new Set<OwnerStockAction>(["purchase", "damaged", "expired"]);
const KEY = /^[A-Za-z0-9_-]{8,80}$/;
const SYSTEM_ACTIONS = new Set(["hold", "confirmation", "cancellation", "pickup"]);

function reasonError(value: string): string | null {
  const text = value.trim();
  if (text.length < 1) {
    return "Enter a reason.";
  }
  if (text.length > 500) {
    return "Reason must be 500 characters or fewer.";
  }
  return null;
}

export function inventoryIdempotencyKey(): string {
  const suffix = globalThis.crypto.randomUUID().replaceAll("-", "");
  return `inv${suffix}`.slice(0, 80);
}

export function idempotencyKeyError(value: string): string | null {
  return KEY.test(value) ? null : "Stock values are not valid";
}

export function holdDeadline(createdAt: string): number | null {
  const time = new Date(createdAt).getTime();
  return Number.isNaN(time) ? null : time + HOLD_MS;
}

export function inventoryRowIsOut(row: Pick<InventoryProduct, "availability" | "available">): boolean {
  return row.availability === false || row.available <= 0;
}

export function canReserveStock(row: Pick<InventoryProduct, "status" | "availability" | "available">): boolean {
  return row.status === "published" && row.availability === true && row.available > 0;
}

export function replacesGymWideStock(product: Pick<InventoryProduct, "stockOnHand" | "branches">): boolean {
  return product.branches.length === 0 && product.stockOnHand > 0;
}

export function movementLabel(action: string): string {
  const labels: Record<string, string> = {
    purchase: "Purchase",
    damaged: "Damaged",
    expired: "Expired",
    correction: "Correction",
    adjustment: "Adjustment",
    hold: "Hold",
    confirmation: "Payment confirmation",
    cancellation: "Cancellation",
    pickup: "Pickup",
  };
  return labels[action] ?? action;
}

export function movementIsSystem(action: string): boolean {
  return SYSTEM_ACTIONS.has(action);
}

export function movementShowsStock(action: string): boolean {
  return action !== "confirmation";
}

export function adjustmentBody(input: {
  action: OwnerStockAction;
  productId: string;
  amount: string;
  reason: string;
  idempotencyKey: string;
  branchId?: string;
}): InventoryAdjustmentBody | { error: string } {
  if (input.productId.length === 0) {
    return { error: "Choose a product." };
  }
  const reasonErrorMessage = reasonError(input.reason);
  if (reasonErrorMessage) {
    return { error: reasonErrorMessage };
  }
  const keyError = idempotencyKeyError(input.idempotencyKey);
  if (keyError) {
    return { error: keyError };
  }
  const amount = input.amount.trim();
  const body: InventoryAdjustmentBody = {
    action: input.action,
    productId: input.productId,
    reason: input.reason.trim(),
    idempotencyKey: input.idempotencyKey,
  };
  const branchId = input.branchId?.trim() ?? "";
  if (branchId.length > 0) {
    body.branchId = branchId;
  }
  if (ABSOLUTE_ACTIONS.has(input.action)) {
    if (!/^[1-9]\d*$/.test(amount)) {
      return { error: "Enter a quantity of at least 1." };
    }
    body.quantity = Number(amount);
    return body;
  }
  if (!/^-?[1-9]\d*$/.test(amount)) {
    return { error: "Enter a quantity change that is not zero." };
  }
  body.quantityDelta = Number(amount);
  return body;
}

export function branchStockBody(input: {
  stockOnHand: string;
  availability: boolean;
  reason: string;
  idempotencyKey: string;
}): { stockOnHand: number; availability: boolean; reason: string; idempotencyKey: string } | { error: string } {
  const reasonProblem = reasonError(input.reason);
  if (reasonProblem) {
    return { error: reasonProblem };
  }
  const keyError = idempotencyKeyError(input.idempotencyKey);
  if (keyError) {
    return { error: keyError };
  }
  if (!/^(0|[1-9]\d*)$/.test(input.stockOnHand.trim())) {
    return { error: "Enter a stock count of 0 or more." };
  }
  return {
    stockOnHand: Number(input.stockOnHand.trim()),
    availability: input.availability,
    reason: input.reason.trim(),
    idempotencyKey: input.idempotencyKey,
  };
}
