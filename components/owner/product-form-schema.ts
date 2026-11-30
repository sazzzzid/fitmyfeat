import { z } from "zod";
import { paiseToRupees, rupeesToPaise } from "@/components/admin/plan-form-schema";
import {
  PLAN_INTERVALS,
  type MembershipProduct,
  type PlanInterval,
  type CreateMembershipProductRequest,
  type UpdateMembershipProductRequest,
} from "@/types/membership-product";

/** Mirrors the backend membership product rules. The backend stays authoritative. */
const MAX_INT = 2_147_483_647;
const MAX_DURATION_DAYS = 3650;
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER = /^\d+$/;
const BENEFIT = /^[\w .,&-]{1,40}$/;
const INTERVAL_DAYS = { monthly: 30, quarterly: 90, yearly: 365 } as const;

export const PLAN_INTERVAL_CHOICES = ["custom", ...PLAN_INTERVALS] as const;
export type PlanIntervalChoice = (typeof PLAN_INTERVAL_CHOICES)[number];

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
  durationDays: z.string(),
  planInterval: z.enum(PLAN_INTERVAL_CHOICES),
  benefits: z.array(z.string().regex(BENEFIT).regex(NOT_ONLY_WHITESPACE)).max(20),
  rules: z.string().max(2000),
}).superRefine((value, ctx) => {
  if (value.planInterval === "custom") {
    const days = value.durationDays.trim();
    if (!WHOLE_NUMBER.test(days) || Number(days) < 1 || Number(days) > MAX_DURATION_DAYS) {
      ctx.addIssue({ code: "custom", path: ["durationDays"], message: "Enter a whole number of days from 1 to 3650" });
    }
  }
  if (value.rules.length > 0 && !NOT_ONLY_WHITESPACE.test(value.rules)) {
    ctx.addIssue({ code: "custom", path: ["rules"], message: "Membership product values are not valid" });
  }
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: "",
  priceRupees: "",
  durationDays: "",
  planInterval: "custom",
  benefits: [],
  rules: "",
};

export function toFormValues(product: MembershipProduct): ProductFormValues {
  return {
    name: product.name,
    priceRupees: paiseToRupees(product.pricePaise),
    durationDays: String(product.durationDays),
    planInterval: product.planInterval ?? "custom",
    benefits: product.benefits ?? [],
    rules: product.rules ?? "",
  };
}

export function toCreateRequest(values: ProductFormValues): CreateMembershipProductRequest {
  const body: CreateMembershipProductRequest = {
    name: values.name,
    pricePaise: rupeesToPaise(values.priceRupees),
  };
  if (values.planInterval === "custom") {
    body.durationDays = Number(values.durationDays.trim());
  } else {
    body.planInterval = values.planInterval;
  }
  if (values.benefits.length > 0) {
    body.benefits = values.benefits;
  }
  if (values.rules.length > 0) {
    body.rules = values.rules;
  }
  return body;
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
  const currentInterval = product.planInterval ?? "custom";
  if (values.planInterval !== currentInterval) {
    if (values.planInterval === "custom") {
      body.planInterval = null;
      body.durationDays = Number(values.durationDays.trim());
    } else {
      body.planInterval = values.planInterval;
    }
  } else if (values.planInterval === "custom" && Number(values.durationDays.trim()) !== product.durationDays) {
    body.durationDays = Number(values.durationDays.trim());
  }
  if (!sameList(values.benefits, product.benefits ?? [])) {
    body.benefits = values.benefits;
  }
  const rules = values.rules.length > 0 ? values.rules : null;
  if (rules !== (product.rules ?? null)) {
    body.rules = rules;
  }
  return Object.keys(body).length > 0 ? body : null;
}

export function intervalDays(interval: PlanInterval): number {
  return INTERVAL_DAYS[interval];
}

function sameList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}
