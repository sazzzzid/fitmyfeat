import { z } from "zod";
import { MAX_INT, rupeesToPaise } from "@/components/admin/plan-form-schema";
import { todayPaidOn } from "@/components/owner/membership-payment-schema";
import { isCalendarDay } from "@/lib/finance-range";
import type { CreateExpenseRequest } from "@/types/finance";

/** Mirrors the backend expense rules. The backend stays authoritative. */
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const RUPEES = /^\d+(\.\d{1,2})?$/;

export const expenseFormSchema = z.object({
  // Stored exactly as submitted, so the category is not trimmed.
  category: z
    .string()
    .min(1, "Category is required")
    .max(64, "Category must be 64 characters or fewer")
    .regex(NOT_ONLY_WHITESPACE, "Category is required"),
  amountRupees: z.string().superRefine((value, ctx) => {
    const amount = value.trim();
    if (!RUPEES.test(amount)) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in rupees with up to 2 decimals" });
      return;
    }
    const paise = rupeesToPaise(amount);
    if (paise < 1) {
      ctx.addIssue({ code: "custom", message: "Enter an amount of at least ₹0.01" });
    } else if (paise > MAX_INT) {
      ctx.addIssue({ code: "custom", message: "Amount is too high" });
    }
  }),
  paidOn: z.string().superRefine((value, ctx) => {
    if (!isCalendarDay(value)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date" });
    }
  }),
  notes: z.string().max(500, "Notes must be 500 characters or fewer"),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export function emptyExpenseForm(now = new Date()): ExpenseFormValues {
  return { category: "", amountRupees: "", paidOn: todayPaidOn(now), notes: "" };
}

/** Omits notes when the field is empty. An amount is whole paise. */
export function toExpenseRequest(values: ExpenseFormValues): CreateExpenseRequest {
  const parsed = expenseFormSchema.parse(values);
  const body: CreateExpenseRequest = {
    category: parsed.category,
    amountPaise: rupeesToPaise(parsed.amountRupees.trim()),
    paidOn: parsed.paidOn,
  };
  if (parsed.notes.length > 0) {
    body.notes = parsed.notes;
  }
  return body;
}
