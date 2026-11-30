import { describe, expect, it } from "vitest";
import { equipmentCreate, INVENTORY_INVALID, itemCreate, stockChange } from "@/components/owner/inventory-form";

describe("inventory forms", () => {
  it("omits the default status and stores a SKU in uppercase", () => {
    expect(equipmentCreate({ name: "Treadmill", category: "cardio", status: "available", location: "", serial: "" })).toEqual({
      name: "Treadmill",
      category: "cardio",
    });
    expect(itemCreate({ name: "Towels", sku: "tw-1", unit: "pcs", onHand: "", reorderAt: "", supplierId: "" })).toEqual({
      name: "Towels",
      sku: "TW-1",
    });
  });

  it("rejects a zero stock change", () => {
    expect(stockChange({ delta: "0", note: "Count" })).toEqual({ error: INVENTORY_INVALID });
  });
});
