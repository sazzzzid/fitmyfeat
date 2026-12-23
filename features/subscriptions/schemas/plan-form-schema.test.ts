import { describe, expect, it } from "vitest";
import {
  MAX_INT,
  planFormSchema,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type PlanFormValues,
} from "@/features/subscriptions/schemas/plan-form-schema";
import { paiseToRupees, rupeesToPaise } from "@/lib/format";
import type { Plan } from "@/features/subscriptions/types/plan";

const valid: PlanFormValues = {
  code: "pro",
  name: "Pro",
  priceRupees: "1499.99",
  trialDays: "14",
  billingInterval: "monthly",
  isActive: true,
  maxMembers: { value: "", unlimited: true },
  maxStaff: { value: "10", unlimited: false },
  maxBranches: { value: "1", unlimited: false },
  maxStorageBytes: { value: "", unlimited: true },
  customDomain: true,
  memberApp: false,
  crm: false,
  analytics: true,
};

const createSchema = planFormSchema("create");

function errorsFor(values: PlanFormValues, mode: "create" | "edit" = "create"): string[] {
  const result = planFormSchema(mode).safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("planFormSchema", () => {
  it("accepts valid create values", () => {
    expect(createSchema.safeParse(valid).success).toBe(true);
  });

  it.each<[string, Partial<PlanFormValues>, string]>([
    ["a code that starts with a digit", { code: "1pro" }, "code"],
    ["a code with uppercase letters", { code: "Pro" }, "code"],
    ["a code longer than 32 characters", { code: `a${"b".repeat(32)}` }, "code"],
    ["an empty name", { name: "" }, "name"],
    ["a whitespace-only name", { name: " \t\r\n" }, "name"],
    ["a 65-character name", { name: "a".repeat(65) }, "name"],
    ["a trial of 366 days", { trialDays: "366" }, "trialDays"],
    ["a negative trial", { trialDays: "-1" }, "trialDays"],
    ["a fractional trial", { trialDays: "1.5" }, "trialDays"],
    ["a negative limit", { maxStaff: { value: "-1", unlimited: false } }, "maxStaff.value"],
    ["a non-integer limit", { maxStaff: { value: "2.5", unlimited: false } }, "maxStaff.value"],
    ["an empty limit", { maxStaff: { value: "", unlimited: false } }, "maxStaff.value"],
    ["a limit above the maximum", { maxStaff: { value: String(MAX_INT + 1), unlimited: false } }, "maxStaff.value"],
    ["a price with 3 decimals", { priceRupees: "1499.999" }, "priceRupees"],
    ["a negative price", { priceRupees: "-1" }, "priceRupees"],
    ["a price above the maximum", { priceRupees: "21474836.48" }, "priceRupees"],
  ])("rejects %s", (_label, change, path) => {
    expect(errorsFor({ ...valid, ...change })).toContain(path);
  });

  it("accepts the largest price and limit", () => {
    expect(
      createSchema.safeParse({
        ...valid,
        priceRupees: "21474836.47",
        maxStaff: { value: String(MAX_INT), unlimited: false },
      }).success,
    ).toBe(true);
  });

  it("ignores the limit value when unlimited", () => {
    expect(createSchema.safeParse({ ...valid, maxBranches: { value: "-5", unlimited: true } }).success).toBe(true);
  });

  it("does not check the code in edit mode", () => {
    expect(errorsFor({ ...valid, code: "" }, "edit")).toEqual([]);
  });
});

describe("rupeesToPaise and paiseToRupees", () => {
  it.each([
    ["1499.99", 149999],
    ["0", 0],
    ["1499.5", 149950],
    ["1499", 149900],
    ["0.01", 1],
    ["21474836.47", MAX_INT],
  ])("converts %s rupees to %i paise", (rupees, paise) => {
    expect(rupeesToPaise(rupees)).toBe(paise);
  });

  it.each([
    [149999, "1499.99"],
    [149900, "1499"],
    [149950, "1499.50"],
    [5, "0.05"],
    [0, "0"],
  ])("formats %i paise as %s", (paise, rupees) => {
    expect(paiseToRupees(paise)).toBe(rupees);
  });

  it.each([0, 1, 99, 100, 149950, 149999, MAX_INT])("round-trips %i paise", (paise) => {
    expect(rupeesToPaise(paiseToRupees(paise))).toBe(paise);
  });
});

describe("request mapping", () => {
  const plan: Plan = {
    code: "basic",
    name: "Basic",
    priceMonthlyPaise: 49950,
    currency: "INR",
    trialDays: 0,
    featureFlags: ["sms_alerts", "analytics"],
    features: { customDomain: false, memberApp: false, crm: false, analytics: true },
    maxMembers: 100,
    maxStaff: null,
    maxBranches: 0,
    maxStorageBytes: 2048,
    billingInterval: "yearly",
    isActive: false,
  };

  it("builds a create request with the four eligibility flags", () => {
    expect(toCreateRequest(valid)).toEqual({
      code: "pro",
      name: "Pro",
      priceMonthlyPaise: 149999,
      trialDays: 14,
      featureFlags: ["custom_domain", "analytics"],
      features: { customDomain: true, memberApp: false, crm: false, analytics: true },
      maxMembers: null,
      maxStaff: 10,
      maxBranches: 1,
      maxStorageBytes: null,
      billingInterval: "monthly",
      isActive: true,
    });
  });

  it("sends only changed fields and never sends code", () => {
    const values = toFormValues(plan);
    expect(toUpdateRequest(values, plan)).toBeNull();
    expect(toUpdateRequest({ ...values, name: "Basic Plus", customDomain: true }, plan)).toEqual({
      name: "Basic Plus",
      features: { customDomain: true, memberApp: false, crm: false, analytics: true },
    });
    expect(toUpdateRequest({ ...values, name: "Basic Plus" }, plan)).not.toHaveProperty("code");
  });

  it("maps a plan to form values", () => {
    const values = toFormValues(plan);
    expect(values.priceRupees).toBe("499.50");
    expect(values.maxStaff).toEqual({ value: "", unlimited: true });
    expect(values.billingInterval).toBe("yearly");
    expect(values.analytics).toBe(true);
  });
});
