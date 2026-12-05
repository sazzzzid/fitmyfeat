import { z } from "zod";
import { paiseToRupees, rupeesToPaise } from "@/components/admin/plan-form-schema";
import { textLengthError } from "@/components/marketplace/marketplace-form";
import type { MarketplaceAddonCatalog, UpdateMarketplaceAddonBody } from "@/types/marketplace-addon";

const RUPEES = /^\d+(\.\d{1,2})?$/;
const WHOLE_DAYS = /^\d+$/;

function rupeeField() {
  return z.string().trim().regex(RUPEES, "Enter a price in rupees with up to 2 decimals");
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
    monthlyRupees: paiseToRupees(catalog.monthlyPricePaise),
    quarterlyRupees: paiseToRupees(catalog.quarterlyPricePaise),
    yearlyRupees: paiseToRupees(catalog.yearlyPricePaise),
    trialDays: String(catalog.trialDays),
    isActive: catalog.isActive,
    reason: "",
  };
}

export function catalogCreateBody(values: AddonCatalogValues) {
  return {
    monthlyPricePaise: rupeesToPaise(values.monthlyRupees),
    quarterlyPricePaise: rupeesToPaise(values.quarterlyRupees),
    yearlyPricePaise: rupeesToPaise(values.yearlyRupees),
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
  if (next.monthlyPricePaise !== current.monthlyPricePaise) {
    body.monthlyPricePaise = next.monthlyPricePaise;
  }
  if (next.quarterlyPricePaise !== current.quarterlyPricePaise) {
    body.quarterlyPricePaise = next.quarterlyPricePaise;
  }
  if (next.yearlyPricePaise !== current.yearlyPricePaise) {
    body.yearlyPricePaise = next.yearlyPricePaise;
  }
  if (next.trialDays !== current.trialDays) {
    body.trialDays = next.trialDays;
  }
  if (values.isActive !== current.isActive) {
    body.isActive = values.isActive;
  }
  if (
    body.monthlyPricePaise === undefined &&
    body.quarterlyPricePaise === undefined &&
    body.yearlyPricePaise === undefined &&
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
