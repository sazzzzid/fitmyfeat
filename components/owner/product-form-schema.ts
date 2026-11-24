import { z } from "zod";
import { paiseToRupees, rupeesToPaise } from "@/components/admin/plan-form-schema";
import type {
  CreateMembershipProductRequest,
  MembershipProduct,
  UpdateMembershipProductRequest,
} from "@/types/membership-product";

/** Mirrors the backend membership product rules. The backend stays authoritative. */
const MAX_INT = 2_147_483_647;
const MAX_DURATION_DAYS = 3650;
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER = /^\d+$/;

export const productFormSchema = z.object({
  // Stored exactly as submitted, so the name is not trimmed.
  name: z
    .string()
    .min(1, "Name is required")
    .max(64, "Name must be 64 characters or fewer")
    .regex(NOT_ONLY_WHITESPACE, "Name is required"),
  priceRupees: z.string().superRefine((value, ctx) => {
    const price = value.trim();
    if (!RUPEES.test(price)) {
      ctx.addIssue({ code: "custom", message: "Enter a price in rupees with up to 2 decimals" });
    } else if (rupeesToPaise(price) > MAX_INT) {
      ctx.addIssue({ code: "custom", message: "Price is too high" });
    }
  }),
  durationDays: z.string().refine((value) => {
    const days = value.trim();
    return WHOLE_NUMBER.test(days) && Number(days) >= 1 && Number(days) <= MAX_DURATION_DAYS;
  }, "Enter a whole number of days from 1 to 3650"),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const EMPTY_PRODUCT_FORM: ProductFormValues = { name: "", priceRupees: "", durationDays: "" };

export function toFormValues(product: MembershipProduct): ProductFormValues {
  return {
    name: product.name,
    priceRupees: paiseToRupees(product.pricePaise),
    durationDays: String(product.durationDays),
  };
}

export function toCreateRequest(values: ProductFormValues): CreateMembershipProductRequest {
  return {
    name: values.name,
    pricePaise: rupeesToPaise(values.priceRupees),
    durationDays: Number(values.durationDays.trim()),
  };
}

/** Sends only the fields that changed. Returns null when nothing changed, so no request is sent. */
export function toUpdateRequest(
  values: ProductFormValues,
  product: MembershipProduct,
): UpdateMembershipProductRequest | null {
  const next = toCreateRequest(values);
  const body: UpdateMembershipProductRequest = {};
  if (next.name !== product.name) {
    body.name = next.name;
  }
  if (next.pricePaise !== product.pricePaise) {
    body.pricePaise = next.pricePaise;
  }
  if (next.durationDays !== product.durationDays) {
    body.durationDays = next.durationDays;
  }
  return Object.keys(body).length > 0 ? body : null;
}
