import type { CreateMemberRequest, UpdateMemberRequest } from "@/features/members/types/member";

export const MEMBER_IMAGE_INVALID = "Member image must be an image";

const MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
const MAX_BYTES = 2_000_000;

/**
 * Copies the bytes into a new File. Clearing the file input drops the original File's bytes,
 * which would send a filename with an empty image part.
 */
export async function keepMemberImage(file: File): Promise<File | null> {
  if (memberImageProblem(file)) {
    return null;
  }
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength < 1 || bytes.byteLength > MAX_BYTES) {
    return null;
  }
  return new File([bytes], file.name, { type: file.type, lastModified: file.lastModified });
}

/** Null when the file can be sent. A missing file is invalid. */
export function memberImageProblem(file: Pick<File, "type" | "size"> | null): string | null {
  if (!file || file.size < 1 || file.size > MAX_BYTES) {
    return MEMBER_IMAGE_INVALID;
  }
  if (!MIME_TYPES.includes(file.type as (typeof MIME_TYPES)[number])) {
    return MEMBER_IMAGE_INVALID;
  }
  return null;
}

/** `/members/<uuid>/image?v=<12 hex>`. The version changes when the photo is replaced. */
const MEMBER_IMAGE_PATH = /^\/members\/[0-9a-f-]{36}\/image\?v=[0-9a-f]{12}$/;

/**
 * The photo is private. The API serves it only with the session cookie and the member view permission,
 * so the `<img>` loads `{API origin}{imageValue}` without `crossOrigin`, and the request can fail with
 * 401, 403, or 404. Any other value, including the old `/uploads/member-images/...` path, is null.
 */
export function memberImageUrl(
  imageValue: string | null | undefined,
  origin = process.env.NEXT_PUBLIC_API_URL ?? "",
): string | null {
  if (typeof imageValue !== "string" || !MEMBER_IMAGE_PATH.test(imageValue)) {
    return null;
  }
  const base = origin.replace(/\/$/, "");
  return base.length > 0 ? `${base}${imageValue}` : null;
}

/** Create is always multipart. An empty notes value is omitted so the API stores null. */
export function memberCreateForm(body: CreateMemberRequest, image: File): FormData {
  const form = new FormData();
  form.append("fullName", body.fullName);
  form.append("contact", body.contact);
  form.append("gender", body.gender);
  if (typeof body.notes === "string") {
    form.append("notes", body.notes);
  }
  if (body.tags && body.tags.length > 0) {
    form.append("tags", JSON.stringify(body.tags));
  }
  if (body.allowDuplicateContact) {
    form.append("allowDuplicateContact", "true");
  }
  form.append("image", image);
  return form;
}

/**
 * A photo replacement is multipart. `notes: null` cannot be expressed as a form field, so it is left
 * out and the caller sends that clear as JSON after the photo is stored.
 */
export function memberUpdateForm(body: UpdateMemberRequest, image: File): FormData {
  const form = new FormData();
  if (body.fullName !== undefined) {
    form.append("fullName", body.fullName);
  }
  if (body.contact !== undefined) {
    form.append("contact", body.contact);
  }
  if (body.gender !== undefined) {
    form.append("gender", body.gender);
  }
  if (typeof body.notes === "string") {
    form.append("notes", body.notes);
  }
  if (body.tags !== undefined) {
    form.append("tags", JSON.stringify(body.tags));
  }
  form.append("image", image);
  return form;
}
