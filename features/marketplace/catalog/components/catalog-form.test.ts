import { describe, expect, it } from "vitest";
import { catalogFormSchema, catalogPatch, catalogWrite } from "@/features/marketplace/catalog/components/catalog-form";
import type { MarketplaceProduct } from "@/features/marketplace/shared";

const values = {
  name: " Shaker ",
  categoryId: "cat-1",
  sku: "shaker1",
  regularRupees: "100",
  sellingRupees: "90",
  quantity: "3",
  brand: "",
  description: "",
  pickupLocation: "",
  availability: true,
  nonDiscounted: false,
  foodCompliance: false,
  manufacturer: "",
  batchNumber: "",
  fssaiLicense: "",
  expiryOn: "",
};

function product(overrides: Partial<MarketplaceProduct> = {}): MarketplaceProduct {
  return {
    id: "product-1",
    gymId: "gym-1",
    categoryId: "cat-1",
    name: "Shaker",
    brand: null,
    description: null,
    sku: "shaker1",
    regularPrice: 100,
    sellingPrice: 90,
    nonDiscounted: false,
    quantity: 3,
    availability: true,
    pickupLocation: null,
    variants: [],
    foodCompliance: false,
    manufacturer: null,
    batchNumber: null,
    fssaiLicense: null,
    expiryOn: null,
    status: "draft",
    rejectionReason: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("catalog form", () => {
  it("sends rupees unchanged and allows a missing brand", () => {
    expect(catalogFormSchema.safeParse(values).success).toBe(true);
    expect(catalogFormSchema.safeParse({ ...values, brand: "" }).success).toBe(true);
    const body = catalogWrite(values, []);
    expect(body).toMatchObject({
      regularPrice: 100,
      sellingPrice: 90,
      brand: null,
      name: "Shaker",
      foodCompliance: false,
      manufacturer: null,
      fssaiLicense: null,
      expiryOn: null,
    });
  });

  it("sends food fields only while food compliance is on", () => {
    const off = catalogWrite(values, []);
    expect(off).toMatchObject({ foodCompliance: false, manufacturer: null, batchNumber: null, fssaiLicense: null, expiryOn: null });
    const food = {
      ...values,
      foodCompliance: true,
      manufacturer: " North Foods ",
      batchNumber: "B-1",
      fssaiLicense: "",
      expiryOn: "2099-01-01T18:30",
    };
    expect(catalogFormSchema.safeParse(food).success).toBe(true);
    expect(catalogWrite(food, [], null)).toEqual({ error: "Enter the FSSAI license, or store one on the seller profile." });
    expect(catalogWrite(food, [], "seller12")).toMatchObject({
      foodCompliance: true,
      manufacturer: "North Foods",
      batchNumber: "B-1",
      fssaiLicense: null,
      expiryOn: new Date("2099-01-01T18:30").toISOString(),
    });
    const cleared = catalogWrite(values, []);
    const current = product({
      foodCompliance: true,
      manufacturer: "North Foods",
      batchNumber: "B-1",
      fssaiLicense: "ABC12345",
      expiryOn: "2099-01-01T00:00:00.000Z",
    });
    if ("error" in cleared) {
      throw new Error(cleared.error);
    }
    expect(catalogPatch(current, cleared)).toMatchObject({
      foodCompliance: false,
      manufacturer: null,
      batchNumber: null,
      fssaiLicense: null,
      expiryOn: null,
    });
  });

  it("rejects a higher selling price and a duplicate variant name", () => {
    expect(catalogFormSchema.safeParse({ ...values, sellingRupees: "120" }).success).toBe(false);
    expect(catalogFormSchema.safeParse({ ...values, nonDiscounted: true, sellingRupees: "90" }).success).toBe(false);
    expect("error" in catalogWrite(values, [{ name: "Size", value: "M" }, { name: "size", value: "L" }])).toBe(true);
  });

  it("sends only changed fields and does not send status", () => {
    const body = catalogWrite(values, []);
    if ("error" in body) {
      throw new Error(body.error);
    }
    expect(catalogPatch(product(), body)).toEqual({ error: "Change a product field." });
    expect(catalogPatch(product(), { ...body, sellingPrice: 89.5 })).toEqual({ sellingPrice: 89.5 });
    expect(catalogPatch(product(), { ...body, quantity: 2 })).toEqual({ error: "Change a product field." });
    expect(catalogPatch(product(), { ...body, quantity: 2 }, { perBranch: true })).toEqual({ error: "Change a product field." });
    expect(catalogPatch(product(), { ...body, quantity: 2 }, { perBranch: false })).toEqual({ quantity: 2 });
    expect(catalogPatch(product(), body, { perBranch: false })).toEqual({ error: "Change a product field." });
    expect(catalogPatch(product(), { ...body, availability: false })).toEqual({ availability: false });
    expect(catalogPatch(product(), { ...body, availability: false })).not.toHaveProperty("quantity");
  });
});
