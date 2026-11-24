import { z } from "zod";
import { rupeesToPaise } from "@/components/admin/plan-form-schema";
import { PAYMENT_METHODS, type MembershipPayment, type PaymentMethod } from "@/types/member";

/** Mirrors the backend payment rules. The amount is not compared with the list price. */
const MAX_INT = 2_147_483_647;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const PAID_ON = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface MembershipPaymentValues {
  amountRupees: string;
  paidOn: string;
  method: string;
}

export const membershipPaymentSchema = z.object({
  amountRupees: z.string().superRefine((value, ctx) => {
    const amount = value.trim();
    if (!RUPEES.test(amount)) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in rupees with up to 2 decimals" });
    } else if (rupeesToPaise(amount) > MAX_INT) {
      ctx.addIssue({ code: "custom", message: "Amount is too high" });
    }
  }),
  paidOn: z.string().superRefine((value, ctx) => {
    if (!isPaidOn(value)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date" });
    }
  }),
  method: z.string().superRefine((value, ctx) => {
    if (!isPaymentMethod(value)) {
      ctx.addIssue({ code: "custom", message: "Choose a method" });
    }
  }),
});

/** The backend stores the calendar date as written, so this is the local date, not the UTC date. */
export function todayPaidOn(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function emptyPayment(amountRupees = ""): MembershipPaymentValues {
  return { amountRupees, paidOn: todayPaidOn(), method: "" };
}

export function toPaymentRequest(values: MembershipPaymentValues): MembershipPayment {
  const parsed = membershipPaymentSchema.parse(values);
  if (!isPaymentMethod(parsed.method)) {
    throw new Error("Choose a method");
  }
  return {
    amountReceivedPaise: rupeesToPaise(parsed.amountRupees.trim()),
    paidOn: parsed.paidOn,
    method: parsed.method,
  };
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

export function isPaidOn(value: string): boolean {
  if (!PAID_ON.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
