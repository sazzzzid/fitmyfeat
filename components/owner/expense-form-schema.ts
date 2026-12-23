import { z } from "zod";
import { todayPaidOn } from "@/components/owner/membership-payment-schema";
import { isCalendarDay } from "@/lib/finance-range";
import type { CreateExpenseRequest } from "@/types/finance";
import { PAYMENT_METHODS } from "@/types/member";

/** Mirrors the backend expense rules. The amount is rupees and is not scaled. */
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const RUPEES = /^\d+(\.\d{1,2})?$/;

export const expenseFormSchema = z.object({
  // Stored exactly as submitted, so the category is not trimmed.
  category: z
    .string()
    .min(1, "Category is required")
    .max(64, "Category must be 64 characters or fewer")
    .regex(NOT_ONLY_WHITESPACE, "Category is required"),
  amount: z.string().superRefine((value, ctx) => {
    const amount = value.trim();
    if (!RUPEES.test(amount)) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in rupees with up to 2 decimals" });
      return;
    }
    if (Number(amount) <= 0) {
      ctx.addIssue({ code: "custom", message: "Enter an amount greater than 0" });
    }
  }),
  paidOn: z.string().superRefine((value, ctx) => {
    if (!isCalendarDay(value)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date" });
    }
  }),
  /** Empty means "Not specified", and nothing is sent. */
  method: z.union([z.literal(""), z.enum(PAYMENT_METHODS)]),
  notes: z.string().max(500, "Notes must be 500 characters or fewer"),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export function emptyExpenseForm(now = new Date()): ExpenseFormValues {
  return { category: "", amount: "", paidOn: todayPaidOn(now), method: "", notes: "" };
}

/** Omits notes when the field is empty, and the method when none is chosen. `amount` is rupees, with at most two decimal places. */
export function toExpenseRequest(values: ExpenseFormValues): CreateExpenseRequest {
  const parsed = expenseFormSchema.parse(values);
  const body: CreateExpenseRequest = {
    category: parsed.category,
    amount: Number(parsed.amount.trim()),
    paidOn: parsed.paidOn,
  };
  if (parsed.method !== "") {
    body.method = parsed.method;
  }
  if (parsed.notes.length > 0) {
    body.notes = parsed.notes;
  }
  return body;
}
