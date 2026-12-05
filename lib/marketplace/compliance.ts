export const PAYMENT_PROOF_PURPOSE =
  "The screenshot lets the gym compare the claim with its own bank credit. It is not proof that the payment arrived.";

export const FOOD_LISTING_INVALID = "Food product listing is not valid";
export const FOOD_PRODUCT_EXPIRED = "Food product is expired";

export interface FoodListing {
  foodCompliance: boolean;
  manufacturer: string | null;
  batchNumber: string | null;
  fssaiLicense: string | null;
  expiryOn: string | null;
}

export function fssaiLicenseError(value: string): string | null {
  const text = value.trim();
  if (text.length === 0) {
    return null;
  }
  if (!/^[A-Za-z0-9]{8,20}$/.test(text)) {
    return "Use 8 to 20 letters or digits, or leave this blank.";
  }
  return null;
}

export function normalizeFssaiLicense(value: string): string | null {
  const text = value.trim();
  return text.length === 0 ? null : text.toUpperCase();
}

/** Same rule as the backend: a food listing needs manufacturer, batch, a future expiry, and a license on the product or the seller profile. */
export function foodListingIssue(
  product: FoodListing,
  sellerLicense: string | null,
  now: Date,
): "missing" | "expired" | null {
  if (!product.foodCompliance) {
    return null;
  }
  const license = product.fssaiLicense || sellerLicense;
  const expiry = product.expiryOn ? new Date(product.expiryOn) : null;
  if (!product.manufacturer || !license || !product.batchNumber || !expiry || Number.isNaN(expiry.getTime())) {
    return "missing";
  }
  if (expiry.getTime() <= now.getTime()) {
    return "expired";
  }
  return null;
}

export function foodListingMessage(issue: "missing" | "expired"): string {
  return issue === "expired" ? FOOD_PRODUCT_EXPIRED : FOOD_LISTING_INVALID;
}

export function expiryFromLocal(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return null;
  }
  const expiry = new Date(value);
  if (Number.isNaN(expiry.getTime())) {
    return null;
  }
  return expiry.toISOString();
}

export function expiryLocalInput(value: string | null): string {
  if (!value) {
    return "";
  }
  const expiry = new Date(value);
  if (Number.isNaN(expiry.getTime())) {
    return "";
  }
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${expiry.getFullYear()}-${pad(expiry.getMonth() + 1)}-${pad(expiry.getDate())}T${pad(expiry.getHours())}:${pad(expiry.getMinutes())}`;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function expiryWarning(value: string | null, now: Date): string | null {
  if (!value) {
    return null;
  }
  const expiry = new Date(value).getTime();
  if (Number.isNaN(expiry) || expiry <= now.getTime()) {
    return null;
  }
  if (expiry - now.getTime() <= WEEK_MS) {
    return "This expiry is within 7 days.";
  }
  return null;
}
