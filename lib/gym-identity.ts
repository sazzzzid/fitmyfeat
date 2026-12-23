/** A stored logo is an uploaded file path (`/uploads/...`). Older text values are not images. */
export function hasUploadedLogo(value: string | null): boolean {
  return value !== null && value.startsWith("/uploads/") && !value.includes("..") && !value.includes('"') && !value.includes("\\");
}

/**
 * The file is public, so the browser loads it from the API origin without a bearer token.
 */
export function logoImageUrl(value: string | null, origin = process.env.NEXT_PUBLIC_API_URL ?? ""): string | null {
  if (!hasUploadedLogo(value)) {
    return null;
  }
  const base = origin.replace(/\/$/, "");
  if (base.length === 0) {
    return null;
  }
  return `${base}${value}`;
}

export const LOGO_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const LOGO_MAX_BYTES = 2_000_000;

/** Null when the file can be uploaded. Checked before the request. */
export function logoFileError(file: Pick<File, "type" | "size">): string | null {
  if (!LOGO_MIME_TYPES.includes(file.type as (typeof LOGO_MIME_TYPES)[number])) {
    return "Choose a PNG, JPEG, WEBP, or GIF image.";
  }
  if (file.size < 1 || file.size > LOGO_MAX_BYTES) {
    return "The image must be 2 MB or smaller.";
  }
  return null;
}

/** Up to two capital letters from the gym name, or "G" when there is no name. */
export function gymInitials(name: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter((word) => word.length > 0);
  const letters = words.slice(0, 2).map((word) => word.charAt(0).toUpperCase());
  return letters.length > 0 ? letters.join("") : "G";
}
