import type { WebsiteContent } from "@/features/gym-website/types/gym-website";

export const CONTENT_INVALID = "Website content is not valid";
export const IMAGE_INVALID = "Website image must be an image";

const FACILITY = /^[\w .,&-]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAPS = /^https:\/\/\S{4,188}$/;

const TEXT_LIMITS = {
  headline: 80,
  intro: 300,
  about: 2000,
  phone: 40,
  address: 200,
  seoTitle: 70,
  seoDescription: 160,
} as const;

export type ContentDraft = {
  [Key in keyof typeof TEXT_LIMITS]: string;
} & {
  email: string;
  mapsUrl: string;
  enquiriesEnabled: boolean;
  trialsEnabled: boolean;
  showPlans: boolean;
  facilities: string[];
  trainerIds: string[];
  productIds: string[];
};

export function contentPatch(current: WebsiteContent, draft: ContentDraft): Partial<WebsiteContent> | { error: string } {
  const body: Partial<WebsiteContent> = {};
  for (const key of Object.keys(TEXT_LIMITS) as (keyof typeof TEXT_LIMITS)[]) {
    const next = textChange(draft[key], current[key], TEXT_LIMITS[key]);
    if (next === "invalid") {
      return { error: CONTENT_INVALID };
    }
    if (next !== "same") {
      body[key] = next;
    }
  }
  const email = emailChange(draft.email, current.email);
  const mapsUrl = mapsChange(draft.mapsUrl, current.mapsUrl);
  if (email === "invalid" || mapsUrl === "invalid") {
    return { error: CONTENT_INVALID };
  }
  if (email !== "same") {
    body.email = email;
  }
  if (mapsUrl !== "same") {
    body.mapsUrl = mapsUrl;
  }
  for (const flag of ["enquiriesEnabled", "trialsEnabled", "showPlans"] as const) {
    if (draft[flag] !== current[flag]) {
      body[flag] = draft[flag];
    }
  }
  if (!sameList(draft.facilities, current.facilities)) {
    if (!validLabels(draft.facilities)) {
      return { error: CONTENT_INVALID };
    }
    body.facilities = draft.facilities;
  }
  if (!sameList(draft.trainerIds, current.trainerIds)) {
    if (!validIds(draft.trainerIds)) {
      return { error: CONTENT_INVALID };
    }
    body.trainerIds = draft.trainerIds;
  }
  if (!sameList(draft.productIds, current.productIds)) {
    if (!validIds(draft.productIds)) {
      return { error: CONTENT_INVALID };
    }
    body.productIds = draft.productIds;
  }
  return Object.keys(body).length > 0 ? body : { error: CONTENT_INVALID };
}

export function testimonialBody(input: { name: string; quote: string }): { name: string; quote: string } | { error: string } {
  if (!isText(input.name, 80) || !isText(input.quote, 300)) {
    return { error: CONTENT_INVALID };
  }
  return input;
}

export function galleryFileError(file: Pick<File, "type" | "size">): string | null {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size < 1 || file.size > 2_000_000) {
    return IMAGE_INVALID;
  }
  return null;
}

export function facilityLabel(value: string): string | null {
  return FACILITY.test(value) && /\S/.test(value) ? value : null;
}

function textChange(draft: string, current: string | null, max: number): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) {
    return "same";
  }
  if (draft.length === 0) {
    return null;
  }
  return isText(draft, max) ? draft : "invalid";
}

function emailChange(draft: string, current: string | null): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) {
    return "same";
  }
  if (draft.length === 0) {
    return null;
  }
  return draft.length <= 80 && EMAIL.test(draft) ? draft : "invalid";
}

function mapsChange(draft: string, current: string | null): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) {
    return "same";
  }
  if (draft.length === 0) {
    return null;
  }
  return MAPS.test(draft) ? draft : "invalid";
}

function validLabels(values: readonly string[]): boolean {
  return values.length <= 30 && new Set(values).size === values.length && values.every((value) => facilityLabel(value) !== null);
}

function validIds(values: readonly string[]): boolean {
  return values.length <= 30 && new Set(values).size === values.length && values.every((value) => UUID.test(value));
}

function sameList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}
