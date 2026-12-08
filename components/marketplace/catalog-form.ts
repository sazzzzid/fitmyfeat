import { z } from "zod";
import { rupeesToPaise } from "@/components/admin/plan-form-schema";
import { textLengthError } from "@/components/marketplace/marketplace-form";
import { priceRuleError, sameVariants, skuError, variantError } from "@/lib/marketplace/catalog";
import { expiryFromLocal, fssaiLicenseError } from "@/lib/marketplace/compliance";
import type { MarketplaceProduct, ProductVariant } from "@/types/marketplace";

const RUPEES = /^\d+(\.\d{1,2})?$/;
const WHOLE = /^\d+$/;

function limited(max: number, empty: string) {
  return z.string().superRefine((value, ctx) => {
    const message = textLengthError(value, max, empty, `Use at most ${max} characters.`);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  });
}

function optionalText(max: number) {
  return z.string().superRefine((value, ctx) => {
    const text = value.trim();
    if (text.length > max) {
      ctx.addIssue({ code: "custom", message: `Use at most ${max} characters.` });
    }
  });
}

export const catalogFormSchema = z.object({
  name: limited(120, "Enter a product name."),
  categoryId: z.string().trim().min(1, "Choose a category."),
  sku: z.string().superRefine((value, ctx) => {
    const message = skuError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
  regularRupees: z.string().trim().regex(RUPEES, "Product price is not valid"),
  sellingRupees: z.string().trim().regex(RUPEES, "Product price is not valid"),
  quantity: z.string().trim().superRefine((value, ctx) => {
    if (!WHOLE.test(value) || Number(value) > 2_147_483_647) {
      ctx.addIssue({ code: "custom", message: "Enter a quantity from 0 through 2147483647." });
    }
  }),
  brand: optionalText(120),
  description: optionalText(2000),
  pickupLocation: optionalText(200),
  availability: z.boolean(),
  nonDiscounted: z.boolean(),
  foodCompliance: z.boolean(),
  manufacturer: z.string(),
  batchNumber: z.string(),
  fssaiLicense: z.string(),
  expiryOn: z.string(),
}).superRefine((value, ctx) => {
  const message = priceRuleError({
    regularPaise: rupeesToPaise(value.regularRupees),
    sellingPaise: rupeesToPaise(value.sellingRupees),
    nonDiscounted: value.nonDiscounted,
  });
  if (message) {
    ctx.addIssue({ code: "custom", path: ["sellingRupees"], message });
  }
  if (!value.foodCompliance) {
    return;
  }
  const manufacturer = value.manufacturer.trim();
  if (manufacturer.length < 1 || manufacturer.length > 160) {
    ctx.addIssue({ code: "custom", path: ["manufacturer"], message: "Enter a manufacturer of 1 to 160 characters." });
  }
  const batch = value.batchNumber.trim();
  if (batch.length < 1 || batch.length > 40) {
    ctx.addIssue({ code: "custom", path: ["batchNumber"], message: "Enter a batch number of 1 to 40 characters." });
  }
  const license = fssaiLicenseError(value.fssaiLicense);
  if (license) {
    ctx.addIssue({ code: "custom", path: ["fssaiLicense"], message: license });
  }
  const expiry = expiryFromLocal(value.expiryOn.trim());
  if (!expiry || new Date(expiry).getTime() <= Date.now()) {
    ctx.addIssue({ code: "custom", path: ["expiryOn"], message: "Enter an expiry date in the future." });
  }
});

export type CatalogFormValues = z.infer<typeof catalogFormSchema>;

export function emptyCatalogForm(): CatalogFormValues {
  return {
    name: "",
    categoryId: "",
    sku: "",
    regularRupees: "",
    sellingRupees: "",
    quantity: "0",
    brand: "",
    description: "",
    pickupLocation: "",
    availability: true,
    nonDiscounted: false,
    foodCompliance: false,
    manufacturer: "",
    batchNumber: "",
    fssaiLicense: "",
    expiryOn: "",
  };
}

export interface CatalogWrite {
  name: string;
  categoryId: string;
  sku: string;
  regularPricePaise: number;
  sellingPricePaise: number;
  quantity: number;
  brand: string | null;
  description: string | null;
  pickupLocation: string | null;
  availability: boolean;
  nonDiscounted: boolean;
  variants: ProductVariant[];
  foodCompliance: boolean;
  manufacturer: string | null;
  batchNumber: string | null;
  fssaiLicense: string | null;
  expiryOn: string | null;
}

function nullable(value: string): string | null {
  const text = value.trim();
  return text.length === 0 ? null : text;
}

export function catalogWrite(
  values: CatalogFormValues,
  variants: readonly ProductVariant[],
  sellerLicense: string | null = null,
): CatalogWrite | { error: string } {
  const variantMessage = variantError(variants);
  if (variantMessage) {
    return { error: variantMessage };
  }
  const food = foodFields(values, sellerLicense);
  if ("error" in food) {
    return food;
  }
  return {
    name: values.name.trim(),
    categoryId: values.categoryId,
    sku: values.sku.trim(),
    regularPricePaise: rupeesToPaise(values.regularRupees),
    sellingPricePaise: rupeesToPaise(values.sellingRupees),
    quantity: Number(values.quantity),
    brand: nullable(values.brand),
    description: nullable(values.description),
    pickupLocation: nullable(values.pickupLocation),
    availability: values.availability,
    nonDiscounted: values.nonDiscounted,
    variants: variants.map((variant) => ({ name: variant.name.trim(), value: variant.value.trim() })),
    ...food,
  };
}

function foodFields(values: CatalogFormValues, sellerLicense: string | null): Pick<CatalogWrite, "foodCompliance" | "manufacturer" | "batchNumber" | "fssaiLicense" | "expiryOn"> | { error: string } {
  if (!values.foodCompliance) {
    return { foodCompliance: false, manufacturer: null, batchNumber: null, fssaiLicense: null, expiryOn: null };
  }
  const license = normalizeLicense(values.fssaiLicense);
  if (!license && !sellerLicense) {
    return { error: "Enter the FSSAI license, or store one on the seller profile." };
  }
  const expiry = expiryFromLocal(values.expiryOn.trim());
  if (!expiry) {
    return { error: "Enter an expiry date in the future." };
  }
  return {
    foodCompliance: true,
    manufacturer: values.manufacturer.trim(),
    batchNumber: values.batchNumber.trim(),
    fssaiLicense: license,
    expiryOn: expiry,
  };
}

function normalizeLicense(value: string): string | null {
  const text = value.trim();
  return text.length === 0 ? null : text.toUpperCase();
}

/**
 * `quantity` is sent only for product-level stock. A product stocked per branch takes its total from the
 * branch rows, and the API refuses a quantity for it.
 */
export function catalogPatch(
  current: MarketplaceProduct,
  next: CatalogWrite,
  stock: { perBranch: boolean } | null = null,
): Partial<CatalogWrite> | { error: string } {
  const patch: Partial<CatalogWrite> = {};
  if (stock && !stock.perBranch && next.quantity !== current.quantity) patch.quantity = next.quantity;
  if (next.name !== current.name) patch.name = next.name;
  if (next.categoryId !== current.categoryId) patch.categoryId = next.categoryId;
  if (next.sku !== (current.sku ?? "")) patch.sku = next.sku;
  if (next.regularPricePaise !== current.regularPricePaise) patch.regularPricePaise = next.regularPricePaise;
  if (next.sellingPricePaise !== current.sellingPricePaise) patch.sellingPricePaise = next.sellingPricePaise;
  if (next.brand !== current.brand) patch.brand = next.brand;
  if (next.description !== current.description) patch.description = next.description;
  if (next.pickupLocation !== current.pickupLocation) patch.pickupLocation = next.pickupLocation;
  if (next.availability !== current.availability) patch.availability = next.availability;
  if (next.nonDiscounted !== current.nonDiscounted) patch.nonDiscounted = next.nonDiscounted;
  if (next.foodCompliance !== current.foodCompliance) patch.foodCompliance = next.foodCompliance;
  if (next.manufacturer !== current.manufacturer) patch.manufacturer = next.manufacturer;
  if (next.batchNumber !== current.batchNumber) patch.batchNumber = next.batchNumber;
  if (next.fssaiLicense !== current.fssaiLicense) patch.fssaiLicense = next.fssaiLicense;
  if (next.expiryOn !== current.expiryOn) patch.expiryOn = next.expiryOn;
  if (!sameVariants(current.variants, next.variants)) patch.variants = next.variants;
  if (Object.keys(patch).length === 0) {
    return { error: "Change a product field." };
  }
  return patch;
}

export function changedReviewField(current: MarketplaceProduct, patch: Partial<CatalogWrite>): boolean {
  return patch.name !== undefined || patch.brand !== undefined || patch.description !== undefined;
}
