import { describe, expect, it } from "vitest";
import { paiseToRupees, rupeesToPaise } from "@/lib/format";
import {
  productFormSchema,
  toCreateRequest,
  toUpdateRequest,
  type ProductFormValues,
} from "@/features/members/schemas/product-form-schema";
import type { MembershipProduct } from "@/features/members/types/membership-product";

const valid: ProductFormValues = {
  name: "Monthly",
  priceRupees: "1500",
  durationDays: "30",
  planInterval: "custom",
  benefits: [],
  rules: "",
};

function product(overrides: Partial<MembershipProduct> = {}): MembershipProduct {
  return {
    id: "product-1",
    name: "Monthly",
    price: 1500,
    durationDays: 30,
    planInterval: null,
    benefits: [],
    rules: null,
    isActive: true,
    createdAt: "2026-11-22T10:00:00.000Z",
    ...overrides,
  };
}

describe("productFormSchema", () => {
  it("accepts a valid product", () => {
    expect(productFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each(["0", "3651", "", "30.5", "-1"])("rejects a duration of %j", (durationDays) => {
    expect(productFormSchema.safeParse({ ...valid, durationDays }).success).toBe(false);
  });

  it("accepts a duration of 1 and 3650 days", () => {
    expect(productFormSchema.safeParse({ ...valid, durationDays: "1" }).success).toBe(true);
    expect(productFormSchema.safeParse({ ...valid, durationDays: "3650" }).success).toBe(true);
  });

  it("rejects more than two decimal places", () => {
    expect(productFormSchema.safeParse({ ...valid, priceRupees: "9.999" }).success).toBe(false);
  });

  it("accepts a whole rupee amount and a two-decimal amount", () => {
    expect(productFormSchema.safeParse({ ...valid, priceRupees: "1000" }).success).toBe(true);
    expect(productFormSchema.safeParse({ ...valid, priceRupees: "9.99" }).success).toBe(true);
  });

  it.each(["", "   ", "a".repeat(65)])("rejects a name of %j", (name) => {
    expect(productFormSchema.safeParse({ ...valid, name }).success).toBe(false);
  });
});

describe("rupee conversion", () => {
  it.each([
    ["0", 0],
    ["1500", 150000],
    ["1499.50", 149950],
    ["0.01", 1],
    ["21474836.47", 2_147_483_647],
  ])("converts %s rupees to %d paise and back", (rupees, paise) => {
    expect(rupeesToPaise(rupees)).toBe(paise);
    expect(paiseToRupees(paise)).toBe(rupees);
  });
});

describe("toCreateRequest", () => {
  it("sends the rupee amount unchanged and days as a number", () => {
    expect(toCreateRequest({ ...valid, priceRupees: "1499.50", durationDays: " 30 " })).toEqual({
      name: "Monthly",
      price: 1499.5,
      durationDays: 30,
    });
    expect(toCreateRequest({ ...valid, priceRupees: "1000" }).price).toBe(1000);
    expect(toCreateRequest({ ...valid, priceRupees: "9.99" }).price).toBe(9.99);
  });

  it("does not send isActive, so the backend defaults it to true", () => {
    expect(toCreateRequest(valid)).not.toHaveProperty("isActive");
  });

  it("sends an interval without a day count", () => {
    expect(toCreateRequest({ ...valid, planInterval: "yearly" })).toEqual({
      name: "Monthly",
      price: 1500,
      planInterval: "yearly",
    });
  });
});

describe("toUpdateRequest", () => {
  it("returns null when nothing changed", () => {
    expect(toUpdateRequest(valid, product())).toBeNull();
  });

  it("sends only the changed fields", () => {
    expect(toUpdateRequest({ ...valid, priceRupees: "1800", durationDays: "45" }, product())).toEqual({
      price: 1800,
      durationDays: 45,
    });
  });

  it("clears an interval and keeps a custom duration", () => {
    expect(toUpdateRequest(valid, product({ planInterval: "monthly", durationDays: 30 }))).toEqual({
      planInterval: null,
      durationDays: 30,
    });
  });
});
