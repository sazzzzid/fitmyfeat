import { describe, expect, it } from "vitest";
import {
  adjustmentBody,
  branchStockBody,
  canReserveStock,
  holdDeadline,
  inventoryRowIsOut,
  movementIsSystem,
  movementShowsStock,
  replacesGymWideStock,
} from "@/lib/marketplace/inventory";
import type { InventoryProduct } from "@/types/marketplace-inventory";

function product(overrides: Partial<InventoryProduct> = {}): InventoryProduct {
  return {
    id: "product-1",
    name: "Shaker",
    sku: "SHAKER-1",
    status: "published",
    availability: true,
    stockOnHand: 5,
    reservedQuantity: 2,
    available: 3,
    branches: [],
    ...overrides,
  };
}

describe("inventory", () => {
  it("uses the summary fields and does not treat the counts as parts of the total", () => {
    expect(inventoryRowIsOut(product({ available: 0 }))).toBe(true);
    expect(inventoryRowIsOut(product({ availability: false, available: 3 }))).toBe(true);
    expect(canReserveStock(product())).toBe(true);
    expect(canReserveStock(product({ available: 0 }))).toBe(false);
    expect(canReserveStock(product({ status: "paused" }))).toBe(false);
  });

  it("warns when the first branch row would replace gym-wide stock", () => {
    expect(replacesGymWideStock(product())).toBe(true);
    expect(replacesGymWideStock(product({ branches: [{ branchId: "b", stockOnHand: 5, availability: true, reservedQuantity: 0 }] }))).toBe(false);
    expect(replacesGymWideStock(product({ stockOnHand: 0 }))).toBe(false);
  });

  it("builds purchase and adjustment bodies without system actions", () => {
    expect(adjustmentBody({
      action: "purchase",
      productId: "product-1",
      amount: "3",
      reason: " Received delivery ",
      idempotencyKey: "rcv-20261204-001",
    })).toEqual({
      action: "purchase",
      productId: "product-1",
      quantity: 3,
      reason: "Received delivery",
      idempotencyKey: "rcv-20261204-001",
    });
    expect(adjustmentBody({
      action: "adjustment",
      productId: "product-1",
      amount: "-2",
      reason: "Count",
      idempotencyKey: "adj-00000001",
    })).toMatchObject({ quantityDelta: -2 });
    expect("error" in adjustmentBody({
      action: "correction",
      productId: "product-1",
      amount: "0",
      reason: "Count",
      idempotencyKey: "adj-00000001",
    })).toBe(true);
    expect("error" in adjustmentBody({
      action: "damaged",
      productId: "product-1",
      amount: "1",
      reason: " ",
      idempotencyKey: "adj-00000001",
    })).toBe(true);
  });

  it("keeps confirmation rows out of the stock columns and marks system rows", () => {
    expect(movementIsSystem("hold")).toBe(true);
    expect(movementIsSystem("purchase")).toBe(false);
    expect(movementShowsStock("confirmation")).toBe(false);
    expect(movementShowsStock("pickup")).toBe(true);
  });

  it("counts a hold as 30 minutes from createdAt", () => {
    expect(holdDeadline("2026-12-04T12:00:00.000Z")).toBe(Date.parse("2026-12-04T12:30:00.000Z"));
    expect(branchStockBody({
      stockOnHand: "4",
      availability: true,
      reason: "Counted shelf",
      idempotencyKey: "branch-shaker-001",
    })).toMatchObject({ stockOnHand: 4 });
  });
});
