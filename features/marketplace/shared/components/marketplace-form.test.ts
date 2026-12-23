import { describe, expect, it } from "vitest";
import { categoryNamePatch, categoryNameSchema, productFormSchema, productPatch, reasonSchema } from "@/features/marketplace/shared/components/marketplace-form";

describe("marketplace forms", () => {
  it("requires a trimmed reason of 1 to 500 characters", () => {
    expect(reasonSchema.safeParse({ reason: "   " }).success).toBe(false);
    expect(reasonSchema.safeParse({ reason: " Closed for review " }).success).toBe(true);
    expect(reasonSchema.safeParse({ reason: "x".repeat(501) }).success).toBe(false);
  });

  it("limits category and product names after trim", () => {
    expect(categoryNameSchema.safeParse({ name: "  " }).success).toBe(false);
    expect(categoryNameSchema.safeParse({ name: "a".repeat(81) }).success).toBe(false);
    expect(categoryNameSchema.safeParse({ name: " Supplements " }).success).toBe(true);
    expect(productFormSchema.safeParse({ name: "Shaker", categoryId: "" }).success).toBe(false);
    expect(productFormSchema.safeParse({ name: "p".repeat(121), categoryId: "cat-1" }).success).toBe(false);
    expect(productFormSchema.safeParse({ name: " Shaker ", categoryId: "cat-1" }).success).toBe(true);
  });

  it("sends only a changed category or product field", () => {
    expect(categoryNamePatch("Shirts", "Shirts")).toEqual({ error: "Change the name." });
    expect(categoryNamePatch("Shirts", "  Tops  ")).toEqual({ name: "Tops" });
    expect(productPatch({ name: "Shaker", categoryId: "cat-1" }, { name: "Shaker", categoryId: "cat-1" })).toEqual({
      error: "Change the name or the category.",
    });
    expect(productPatch({ name: "Shaker", categoryId: "cat-1" }, { name: " Bottle ", categoryId: "cat-1" })).toEqual({
      name: "Bottle",
    });
    expect(productPatch({ name: "Shaker", categoryId: "cat-1" }, { name: "Shaker", categoryId: "cat-2" })).toEqual({
      categoryId: "cat-2",
    });
  });
});
