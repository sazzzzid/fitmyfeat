import { describe, expect, it } from "vitest";
import {
  BELOW_RESERVED_MESSAGE,
  NEGATIVE_STOCK_MESSAGE,
  adjustmentBody,
  branchFreeUnits,
  branchReservationProblem,
  branchStockBody,
  branchStockTotal,
  productStockError,
  stockedPerBranch,
  canReserveStock,
  holdDeadline,
  inventoryRowIsOut,
  movementIsSystem,
  movementShowsStock,
  replacesGymWideStock,
} from "@/features/marketplace/inventory/lib/inventory";
import type { InventoryProduct } from "@/features/marketplace/inventory/types/marketplace-inventory";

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

  it("tells product-level stock from branch stock and totals the branch rows", () => {
    const perBranch = product({
      branches: [
        { branchId: "north", stockOnHand: 4, availability: true, reservedQuantity: 1 },
        { branchId: "south", stockOnHand: 2, availability: false, reservedQuantity: 0 },
      ],
    });
    expect(stockedPerBranch(product())).toBe(false);
    expect(stockedPerBranch(perBranch)).toBe(true);
    expect(stockedPerBranch(undefined)).toBe(false);
    expect(branchStockTotal(perBranch)).toBe(6);
    expect(branchFreeUnits({ stockOnHand: 4, reservedQuantity: 1 })).toBe(3);
    expect(branchFreeUnits({ stockOnHand: 1, reservedQuantity: 3 })).toBe(0);
  });

  it("checks the chosen branch before a reservation", () => {
    const perBranch = product({
      branches: [
        { branchId: "north", stockOnHand: 4, availability: true, reservedQuantity: 1 },
        { branchId: "south", stockOnHand: 2, availability: false, reservedQuantity: 0 },
        { branchId: "east", stockOnHand: 1, availability: true, reservedQuantity: 1 },
      ],
    });
    expect(branchReservationProblem(perBranch, "north", 3)).toBeNull();
    expect(branchReservationProblem(perBranch, "north", 4)).toContain("Only 3 free");
    expect(branchReservationProblem(perBranch, "south", 1)).toContain("turned off");
    expect(branchReservationProblem(perBranch, "east", 1)).toContain("No free units");
    expect(branchReservationProblem(perBranch, "west", 1)).toContain("no stock");
    expect(branchReservationProblem(product(), "west", 99)).toBeNull();
    expect(branchReservationProblem(perBranch, "", 1)).toBeNull();
  });

  it("keeps product-level stock at or above the reserved count", () => {
    expect(productStockError("2", 2)).toBeNull();
    expect(productStockError("1", 2)).toBe(BELOW_RESERVED_MESSAGE);
    expect(productStockError("-1", 0)).toBe(NEGATIVE_STOCK_MESSAGE);
    expect(productStockError("x", 0)).toBe("Enter a quantity from 0 through 2147483647.");
  });

  it("requires a branch when the product is stocked per branch", () => {
    const base = { action: "purchase" as const, productId: "product-1", amount: "1", reason: "Delivery", idempotencyKey: "adj-00000001" };
    expect(adjustmentBody({ ...base, requireBranch: true })).toEqual({ error: "Choose a branch. Stock for this product is set per branch." });
    expect(adjustmentBody({ ...base, requireBranch: true, branchId: "north" })).toMatchObject({ branchId: "north", quantity: 1 });
  });
});
