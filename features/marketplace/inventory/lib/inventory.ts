import type { InventoryAdjustmentBody, InventoryBranchStock, InventoryProduct, OwnerStockAction } from "@/features/marketplace/inventory/types/marketplace-inventory";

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

export const PER_BRANCH_STOCK_MESSAGE = "Stock for this product is set per branch";
export const BELOW_RESERVED_MESSAGE = "Stock cannot fall below reserved quantity";
export const NEGATIVE_STOCK_MESSAGE = "Stock cannot be negative";
export const BRANCH_STOCK_MISSING_MESSAGE = "Branch stock was not found";

/** A product with any branch stock row is stocked per branch. Its product total is the sum of the rows. */
export function stockedPerBranch(product: Pick<InventoryProduct, "branches"> | null | undefined): boolean {
  return (product?.branches.length ?? 0) > 0;
}

export function branchStockTotal(product: Pick<InventoryProduct, "branches">): number {
  return product.branches.reduce((total, row) => total + row.stockOnHand, 0);
}

export function branchFreeUnits(row: Pick<InventoryBranchStock, "stockOnHand" | "reservedQuantity">): number {
  return Math.max(0, row.stockOnHand - row.reservedQuantity);
}

/** Null when this branch can take the reservation, or when the product is not stocked per branch. */
export function branchReservationProblem(
  product: Pick<InventoryProduct, "branches"> | null | undefined,
  branchId: string,
  quantity: number,
): string | null {
  if (!product || !stockedPerBranch(product) || branchId.length === 0) {
    return null;
  }
  const row = product.branches.find((item) => item.branchId === branchId);
  if (!row) {
    return "This branch has no stock for this product. Add it in the branch stock editor, or choose another branch.";
  }
  if (!row.availability) {
    return "This product is turned off at this branch. Choose another branch.";
  }
  const free = branchFreeUnits(row);
  if (free < quantity) {
    return free === 0 ? "No free units at this branch. Choose another branch." : `Only ${free} free at this branch. Lower the quantity or choose another branch.`;
  }
  return null;
}

/** Product-level stock typed into the product edit form. */
export function productStockError(value: string, reservedQuantity: number): string | null {
  const text = value.trim();
  if (!/^\d+$/.test(text)) {
    return /^-\d+$/.test(text) ? NEGATIVE_STOCK_MESSAGE : "Enter a quantity from 0 through 2147483647.";
  }
  if (Number(text) < reservedQuantity) {
    return BELOW_RESERVED_MESSAGE;
  }
  return null;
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
  requireBranch?: boolean;
}): InventoryAdjustmentBody | { error: string } {
  if (input.productId.length === 0) {
    return { error: "Choose a product." };
  }
  if (input.requireBranch && (input.branchId?.trim() ?? "").length === 0) {
    return { error: "Choose a branch. Stock for this product is set per branch." };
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
