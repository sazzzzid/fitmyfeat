import { z } from "zod";
import type { CreatePlanRequest, Plan, PlanLimit, UpdatePlanRequest } from "@/types/plan";

/** Mirrors the backend Plan rules (dolphin-backend plan-values.ts). The backend stays authoritative. */
export const MAX_INT = 2_147_483_647;
const MAX_TRIAL_DAYS = 365;
const MAX_FEATURE_FLAGS = 50;
const PLAN_CODE = /^[a-z][a-z0-9_]{0,31}$/;
const FEATURE_FLAG = /^[a-z][a-z0-9_]{0,63}$/;
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER = /^\d+$/;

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
    // Stored exactly as submitted, so it is not trimmed.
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
    trialDays: z.string().refine((value) => {
      const days = value.trim();
      return WHOLE_NUMBER.test(days) && Number(days) <= MAX_TRIAL_DAYS;
    }, "Enter a whole number of days from 0 to 365"),
    featureFlags: z.string().superRefine((value, ctx) => {
      const message = featureFlagsError(parseFeatureFlags(value));
      if (message) {
        ctx.addIssue({ code: "custom", message });
      }
    }),
    maxMembers: limitSchema,
    maxStaff: limitSchema,
    maxBranches: limitSchema,
  });
}

export type PlanFormValues = z.infer<ReturnType<typeof planFormSchema>>;

export const EMPTY_PLAN_FORM: PlanFormValues = {
  code: "",
  name: "",
  priceRupees: "",
  trialDays: "0",
  featureFlags: "",
  maxMembers: { value: "", unlimited: false },
  maxStaff: { value: "", unlimited: false },
  maxBranches: { value: "", unlimited: false },
};

/** Splits a comma-separated list, trims each key, and drops empty entries. */
export function parseFeatureFlags(text: string): string[] {
  return text
    .split(",")
    .map((flag) => flag.trim())
    .filter((flag) => flag.length > 0);
}

function featureFlagsError(flags: readonly string[]): string | null {
  if (flags.length > MAX_FEATURE_FLAGS) {
    return `Use ${MAX_FEATURE_FLAGS} flags or fewer`;
  }
  const seen = new Set<string>();
  for (const flag of flags) {
    if (!FEATURE_FLAG.test(flag)) {
      return `"${flag}" is not a valid flag. Use lowercase letters, digits, and underscores, starting with a letter`;
    }
    if (seen.has(flag)) {
      return `"${flag}" is listed more than once`;
    }
    seen.add(flag);
  }
  return null;
}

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

function planValues(values: PlanFormValues): Omit<CreatePlanRequest, "code" | "isActive"> {
  return {
    name: values.name,
    priceMonthlyPaise: rupeesToPaise(values.priceRupees),
    trialDays: Number(values.trialDays.trim()),
    featureFlags: parseFeatureFlags(values.featureFlags),
    maxMembers: toLimit(values.maxMembers),
    maxStaff: toLimit(values.maxStaff),
    maxBranches: toLimit(values.maxBranches),
  };
}

/** The backend defaults `isActive` to true, so a new plan is visible to owners right away. */
export function toCreateRequest(values: PlanFormValues): CreatePlanRequest {
  return { code: values.code, ...planValues(values) };
}

/** Sends every editable field. Never includes `code`, which the backend rejects. */
export function toUpdateRequest(values: PlanFormValues): UpdatePlanRequest {
  return planValues(values);
}

export function toFormValues(plan: Plan): PlanFormValues {
  return {
    code: plan.code,
    name: plan.name,
    priceRupees: paiseToRupees(plan.priceMonthlyPaise),
    trialDays: String(plan.trialDays),
    featureFlags: plan.featureFlags.join(", "),
    maxMembers: fromLimit(plan.maxMembers),
    maxStaff: fromLimit(plan.maxStaff),
    maxBranches: fromLimit(plan.maxBranches),
  };
}
