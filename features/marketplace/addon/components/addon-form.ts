import { z } from "zod";
import { MAX_RUPEES, parseRupees, RUPEES_PATTERN, rupeeInput, sameRupees } from "@/lib/format";
import { textLengthError } from "@/features/marketplace/shared";
import type { MarketplaceAddonCatalog, UpdateMarketplaceAddonBody } from "@/features/marketplace/addon/types/marketplace-addon";

const WHOLE_DAYS = /^\d+$/;

function rupeeField() {
  return z
    .string()
    .trim()
    .regex(RUPEES_PATTERN, "Enter a price in rupees with up to 2 decimals")
    .refine((value) => Number(value) <= MAX_RUPEES, "Enter a price of at most ₹21,474,836.47");
}

function reasonField() {
  return z.string().superRefine((value, ctx) => {
    const message = textLengthError(value, 500, "Enter a reason.", "Reason must be 500 characters or fewer.");
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  });
}

function trialField() {
  return z.string().trim().superRefine((value, ctx) => {
    if (!WHOLE_DAYS.test(value) || Number(value) > 365) {
      ctx.addIssue({ code: "custom", message: "Trial days must be a whole number from 0 to 365." });
    }
  });
}

export const addonCatalogSchema = z.object({
  monthlyRupees: rupeeField(),
  quarterlyRupees: rupeeField(),
  yearlyRupees: rupeeField(),
  trialDays: trialField(),
  isActive: z.boolean(),
  reason: reasonField(),
});

export type AddonCatalogValues = z.infer<typeof addonCatalogSchema>;

export function emptyCatalogForm(): AddonCatalogValues {
  return {
    monthlyRupees: "",
    quarterlyRupees: "",
    yearlyRupees: "",
    trialDays: "0",
    isActive: true,
    reason: "",
  };
}

export function catalogFormValues(catalog: MarketplaceAddonCatalog): AddonCatalogValues {
  return {
    monthlyRupees: rupeeInput(catalog.monthlyPrice),
    quarterlyRupees: rupeeInput(catalog.quarterlyPrice),
    yearlyRupees: rupeeInput(catalog.yearlyPrice),
    trialDays: String(catalog.trialDays),
    isActive: catalog.isActive,
    reason: "",
  };
}

export function catalogCreateBody(values: AddonCatalogValues) {
  return {
    monthlyPrice: parseRupees(values.monthlyRupees) ?? 0,
    quarterlyPrice: parseRupees(values.quarterlyRupees) ?? 0,
    yearlyPrice: parseRupees(values.yearlyRupees) ?? 0,
    trialDays: Number(values.trialDays),
    reason: values.reason.trim(),
  };
}

export function catalogPatch(
  current: MarketplaceAddonCatalog,
  values: AddonCatalogValues,
): UpdateMarketplaceAddonBody | { error: string } {
  const next = catalogCreateBody(values);
  const body: UpdateMarketplaceAddonBody = { reason: next.reason };
  if (!sameRupees(next.monthlyPrice, current.monthlyPrice)) {
    body.monthlyPrice = next.monthlyPrice;
  }
  if (!sameRupees(next.quarterlyPrice, current.quarterlyPrice)) {
    body.quarterlyPrice = next.quarterlyPrice;
  }
  if (!sameRupees(next.yearlyPrice, current.yearlyPrice)) {
    body.yearlyPrice = next.yearlyPrice;
  }
  if (next.trialDays !== current.trialDays) {
    body.trialDays = next.trialDays;
  }
  if (values.isActive !== current.isActive) {
    body.isActive = values.isActive;
  }
  if (
    body.monthlyPrice === undefined &&
    body.quarterlyPrice === undefined &&
    body.yearlyPrice === undefined &&
    body.trialDays === undefined &&
    body.isActive === undefined
  ) {
    return { error: "Change a price, the trial length, or availability." };
  }
  return body;
}

export const complimentarySchema = z.object({
  expiresAt: z.string().trim().min(1, "Choose a date and time."),
  reason: reasonField(),
});

export type ComplimentaryValues = z.infer<typeof complimentarySchema>;
