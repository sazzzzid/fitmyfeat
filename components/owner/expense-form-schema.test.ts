import { describe, expect, it } from "vitest";
import { expenseFormSchema, toExpenseRequest, type ExpenseFormValues } from "@/components/owner/expense-form-schema";

function values(overrides: Partial<ExpenseFormValues> = {}): ExpenseFormValues {
  return {
    category: "Rent",
    amountRupees: "10.50",
    paidOn: "2026-11-22",
    notes: "",
    ...overrides,
  };
}

describe("expenseFormSchema", () => {
  it("accepts a category, a paise amount, and a real date", () => {
    expect(expenseFormSchema.safeParse(values()).success).toBe(true);
  });

  it("rejects an empty category, spaces only, and more than 64 characters", () => {
    expect(expenseFormSchema.safeParse(values({ category: "" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ category: "   " })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ category: "r".repeat(65) })).success).toBe(false);
  });

  it("rejects zero, three decimals, and an amount above the stored maximum", () => {
    expect(expenseFormSchema.safeParse(values({ amountRupees: "0" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ amountRupees: "0.00" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ amountRupees: "1.001" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ amountRupees: "21474836.48" })).success).toBe(false);
  });

  it("rejects a date that is not a real day", () => {
    expect(expenseFormSchema.safeParse(values({ paidOn: "2026-02-31" })).success).toBe(false);
  });

  it("rejects notes longer than 500 characters", () => {
    expect(expenseFormSchema.safeParse(values({ notes: "n".repeat(501) })).success).toBe(false);
  });
});

describe("toExpenseRequest", () => {
  it("converts rupees to paise and omits empty notes", () => {
    expect(toExpenseRequest(values())).toEqual({
      category: "Rent",
      amountPaise: 1050,
      paidOn: "2026-11-22",
    });
  });

  it("keeps notes, including spaces, and does not trim the category", () => {
    expect(toExpenseRequest(values({ category: " Rent ", notes: "  due " }))).toEqual({
      category: " Rent ",
      amountPaise: 1050,
      paidOn: "2026-11-22",
      notes: "  due ",
    });
  });
});
