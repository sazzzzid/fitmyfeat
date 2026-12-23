import { describe, expect, it } from "vitest";
import { expenseFormSchema, toExpenseRequest, type ExpenseFormValues } from "@/features/gym-finance/schemas/expense-form-schema";

function values(overrides: Partial<ExpenseFormValues> = {}): ExpenseFormValues {
  return {
    category: "Rent",
    amount: "10.50",
    paidOn: "2026-11-22",
    method: "",
    notes: "",
    ...overrides,
  };
}

describe("expenseFormSchema", () => {
  it("accepts a category, a rupee amount, and a real date", () => {
    expect(expenseFormSchema.safeParse(values()).success).toBe(true);
    expect(expenseFormSchema.safeParse(values({ amount: "500" })).success).toBe(true);
    expect(expenseFormSchema.safeParse(values({ amount: "9.99" })).success).toBe(true);
  });

  it("rejects an empty category, spaces only, and more than 64 characters", () => {
    expect(expenseFormSchema.safeParse(values({ category: "" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ category: "   " })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ category: "r".repeat(65) })).success).toBe(false);
  });

  it("rejects zero and more than two decimal places", () => {
    expect(expenseFormSchema.safeParse(values({ amount: "0" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ amount: "0.00" })).success).toBe(false);
    expect(expenseFormSchema.safeParse(values({ amount: "1.001" })).success).toBe(false);
  });

  it("rejects a date that is not a real day", () => {
    expect(expenseFormSchema.safeParse(values({ paidOn: "2026-02-31" })).success).toBe(false);
  });

  it("accepts no method or a known one, and rejects anything else", () => {
    expect(expenseFormSchema.safeParse(values({ method: "" })).success).toBe(true);
    for (const method of ["cash", "upi", "card"] as const) {
      expect(expenseFormSchema.safeParse(values({ method })).success).toBe(true);
    }
    for (const method of ["Cash", "cheque", " upi", "unspecified"]) {
      expect(expenseFormSchema.safeParse({ ...values(), method }).success).toBe(false);
    }
  });

  it("rejects notes longer than 500 characters", () => {
    expect(expenseFormSchema.safeParse(values({ notes: "n".repeat(501) })).success).toBe(false);
  });
});

describe("toExpenseRequest", () => {
  it("sends the rupee amount unchanged and omits empty notes", () => {
    expect(toExpenseRequest(values())).toEqual({
      category: "Rent",
      amount: 10.5,
      paidOn: "2026-11-22",
    });
    expect(toExpenseRequest(values({ amount: "500" })).amount).toBe(500);
    expect(toExpenseRequest(values({ amount: "9.99" })).amount).toBe(9.99);
  });

  it("keeps notes, including spaces, and does not trim the category", () => {
    expect(toExpenseRequest(values({ category: " Rent ", notes: "  due " }))).toEqual({
      category: " Rent ",
      amount: 10.5,
      paidOn: "2026-11-22",
      notes: "  due ",
    });
  });

  it("sends method only when one is chosen", () => {
    expect(toExpenseRequest(values())).not.toHaveProperty("method");
    expect(toExpenseRequest(values({ method: "upi" }))).toEqual({
      category: "Rent",
      amount: 10.5,
      paidOn: "2026-11-22",
      method: "upi",
    });
  });
});
