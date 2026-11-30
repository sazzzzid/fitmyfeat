import { z } from "zod";
import type { BillingInterval, CreatePlanRequest, Plan, PlanFeatures, PlanLimit, UpdatePlanRequest } from "@/types/plan";

/** Mirrors the backend Plan rules. The backend stays authoritative. */
export const MAX_INT = 2_147_483_647;
const MAX_TRIAL_DAYS = 365;
const PLAN_CODE = /^[a-z][a-z0-9_]{0,31}$/;
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER = /^\d+$/;

export const PLAN_FEATURE_FIELDS = [
  { key: "customDomain", flag: "custom_domain", label: "Custom domain" },
  { key: "memberApp", flag: "member_app", label: "Member app" },
  { key: "crm", flag: "crm", label: "CRM" },
  { key: "analytics", flag: "analytics", label: "Analytics" },
] as const satisfies ReadonlyArray<{ key: keyof PlanFeatures; flag: string; label: string }>;

export const BILLING_INTERVALS = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
] as const satisfies ReadonlyArray<{ value: BillingInterval; label: string }>;

export type PlanFormMode = "create" | "edit";

const limitSchema = z
  .object({ value: z.string(), unlimited: z.boolean() })
  .superRefine((limit, ctx) => {
    if (limit.unlimited) {
      return;
    }
    const value = limit.value.trim();
    if (!WHOLE_NUMBER.test(value)) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a whole number, 0 or more" });
    } else if (Number(value) > MAX_INT) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Limit is too high" });
    }
  });

export function planFormSchema(mode: PlanFormMode) {
  return z.object({
    code:
      mode === "create"
        ? z
            .string()
            .regex(PLAN_CODE, "Use up to 32 lowercase letters, digits, or underscores, starting with a letter")
        : z.string(),
    name: z
      .string()
      .min(1, "Name is required")
      .max(64, "Name must be 64 characters or fewer")
      .regex(NOT_ONLY_WHITESPACE, "Name is required"),
    priceRupees: z.string().superRefine((value, ctx) => {
      const price = value.trim();
      if (!RUPEES.test(price)) {
        ctx.addIssue({ code: "custom", message: "Enter a catalog price in rupees with up to 2 decimals" });
      } else if (rupeesToPaise(price) > MAX_INT) {
        ctx.addIssue({ code: "custom", message: "Price is too high" });
      }
    }),
    trialDays: z.string().refine((value) => {
      const days = value.trim();
      return WHOLE_NUMBER.test(days) && Number(days) <= MAX_TRIAL_DAYS;
    }, "Enter a whole number of days from 0 to 365"),
    billingInterval: z.enum(["monthly", "quarterly", "yearly"]),
    isActive: z.boolean(),
    maxMembers: limitSchema,
    maxStaff: limitSchema,
    maxBranches: limitSchema,
    maxStorageBytes: limitSchema,
    customDomain: z.boolean(),
    memberApp: z.boolean(),
    crm: z.boolean(),
    analytics: z.boolean(),
  });
}

export type PlanFormValues = z.infer<ReturnType<typeof planFormSchema>>;

export const EMPTY_PLAN_FORM: PlanFormValues = {
  code: "",
  name: "",
  priceRupees: "",
  trialDays: "0",
  billingInterval: "monthly",
  isActive: true,
  maxMembers: { value: "", unlimited: false },
  maxStaff: { value: "", unlimited: false },
  maxBranches: { value: "", unlimited: false },
  maxStorageBytes: { value: "", unlimited: false },
  customDomain: false,
  memberApp: false,
  crm: false,
  analytics: false,
};

/** Exact decimal conversion with no floating-point rounding. Expects a value that matches `RUPEES`. */
export function rupeesToPaise(rupees: string): number {
  const [whole = "0", fraction = ""] = rupees.trim().split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function paiseToRupees(paise: number): string {
  const whole = Math.floor(paise / 100);
  const fraction = paise % 100;
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, "0")}`;
}

function toLimit(limit: PlanFormValues["maxMembers"]): PlanLimit {
  return limit.unlimited ? null : Number(limit.value.trim());
}

function fromLimit(value: PlanLimit): PlanFormValues["maxMembers"] {
  return value === null ? { value: "", unlimited: true } : { value: String(value), unlimited: false };
}

function featuresOf(values: PlanFormValues): PlanFeatures {
  return {
    customDomain: values.customDomain,
    memberApp: values.memberApp,
    crm: values.crm,
    analytics: values.analytics,
  };
}

function featureFlagsOf(features: PlanFeatures): string[] {
  return PLAN_FEATURE_FIELDS.filter((field) => features[field.key]).map((field) => field.flag);
}

function sameLimit(left: PlanFormValues["maxMembers"], right: PlanLimit): boolean {
  return toLimit(left) === right;
}

export function toCreateRequest(values: PlanFormValues): CreatePlanRequest {
  const features = featuresOf(values);
  return {
    code: values.code,
    name: values.name,
    priceMonthlyPaise: rupeesToPaise(values.priceRupees),
    trialDays: Number(values.trialDays.trim()),
    featureFlags: featureFlagsOf(features),
    features,
    maxMembers: toLimit(values.maxMembers),
    maxStaff: toLimit(values.maxStaff),
    maxBranches: toLimit(values.maxBranches),
    maxStorageBytes: toLimit(values.maxStorageBytes),
    billingInterval: values.billingInterval,
    isActive: values.isActive,
  };
}

/** Sends only what changed. `features` replaces the four toggles and leaves any other flags in place. */
export function toUpdateRequest(values: PlanFormValues, plan: Plan): UpdatePlanRequest | null {
  const patch: UpdatePlanRequest = {};
  const features = featuresOf(values);
  if (values.name !== plan.name) {
    patch.name = values.name;
  }
  if (rupeesToPaise(values.priceRupees) !== plan.priceMonthlyPaise) {
    patch.priceMonthlyPaise = rupeesToPaise(values.priceRupees);
  }
  if (Number(values.trialDays.trim()) !== plan.trialDays) {
    patch.trialDays = Number(values.trialDays.trim());
  }
  if (values.billingInterval !== plan.billingInterval) {
    patch.billingInterval = values.billingInterval;
  }
  if (values.isActive !== plan.isActive) {
    patch.isActive = values.isActive;
  }
  if (!sameLimit(values.maxMembers, plan.maxMembers)) {
    patch.maxMembers = toLimit(values.maxMembers);
  }
  if (!sameLimit(values.maxStaff, plan.maxStaff)) {
    patch.maxStaff = toLimit(values.maxStaff);
  }
  if (!sameLimit(values.maxBranches, plan.maxBranches)) {
    patch.maxBranches = toLimit(values.maxBranches);
  }
  if (!sameLimit(values.maxStorageBytes, plan.maxStorageBytes)) {
    patch.maxStorageBytes = toLimit(values.maxStorageBytes);
  }
  if (PLAN_FEATURE_FIELDS.some((field) => features[field.key] !== plan.features[field.key])) {
    patch.features = features;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

export function toFormValues(plan: Plan): PlanFormValues {
  return {
    code: plan.code,
    name: plan.name,
    priceRupees: paiseToRupees(plan.priceMonthlyPaise),
    trialDays: String(plan.trialDays),
    billingInterval: plan.billingInterval,
    isActive: plan.isActive,
    maxMembers: fromLimit(plan.maxMembers),
    maxStaff: fromLimit(plan.maxStaff),
    maxBranches: fromLimit(plan.maxBranches),
    maxStorageBytes: fromLimit(plan.maxStorageBytes),
    customDomain: plan.features.customDomain,
    memberApp: plan.features.memberApp,
    crm: plan.features.crm,
    analytics: plan.features.analytics,
  };
}

export function billingIntervalLabel(interval: BillingInterval): string {
  return BILLING_INTERVALS.find((item) => item.value === interval)?.label ?? interval;
}
