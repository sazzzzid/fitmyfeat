import { z } from "zod";
import { GYM_STATUS, type GymStatus } from "@/constants/permissions";
import type { Gym, UpdateGymProfileRequest, UpdateGymSetupRequest } from "@/features/gym-setup/types/gym";

const required = (label: string) => z.string().min(1, `${label} is required`);

const EMAIL_MAX = 254;
const DESCRIPTION_MAX = 500;
const MAPS_URL_MAX = 2048;

/** Mirrors the backend email rule: one `@` with text on both sides, no spaces, 3 to 254 characters. Not trimmed. */
export function isGymEmail(value: string): boolean {
  if (value.length < 3 || value.length > EMAIL_MAX || /[ \t\r\n]/.test(value)) {
    return false;
  }
  const at = value.indexOf("@");
  return at > 0 && at < value.length - 1 && value.indexOf("@", at + 1) === -1;
}

/** Mirrors the backend map link rule: an absolute `https://` URL with a host, up to 2048 characters. */
export function isMapsUrl(value: string): boolean {
  if (value.length < 1 || value.length > MAPS_URL_MAX || !/^https:\/\//i.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/** An empty value means "not set". A filled value must pass the rule. Values are never trimmed. */
const optional = (valid: (value: string) => boolean, message: string) =>
  z.string().refine((value) => value.length === 0 || valid(value), message);

import { hasUploadedLogo } from "@/lib/gym-identity";

/** Mirrors the backend rule that a submitted gym value has at least one character. */
export const gymFormSchema = z.object({
  gymName: required("Gym name"),
  address: required("Address"),
  contact: required("Contact"),
  timing: required("Opening hours"),
  contactEmail: optional(isGymEmail, "Enter an email like name@example.com"),
  description: optional((value) => value.length <= DESCRIPTION_MAX, `Description must be ${DESCRIPTION_MAX} characters or fewer`),
  mapsUrl: optional(isMapsUrl, "Enter a link that starts with https://"),
});

export type GymFormValues = z.infer<typeof gymFormSchema>;

export function toGymFormValues(gym: Gym): GymFormValues {
  return {
    gymName: gym.gymName ?? "",
    address: gym.address ?? "",
    contact: gym.contact ?? "",
    timing: gym.timing ?? "",
    contactEmail: gym.contactEmail ?? "",
    description: gym.description ?? "",
    mapsUrl: gym.mapsUrl ?? "",
  };
}

export interface GymUpdates {
  profile: UpdateGymProfileRequest | null;
  setup: UpdateGymSetupRequest | null;
}

/**
 * Sends only what changed. Name, address, contact, and the optional fields are profile fields.
 * Opening hours are setup. The logo is uploaded separately and is never part of either body.
 */
export function toGymUpdates(values: GymFormValues, gym: Gym): GymUpdates {
  const current = toGymFormValues(gym);
  const profile: UpdateGymProfileRequest = {};
  if (values.gymName !== current.gymName) {
    profile.gymName = values.gymName;
  }
  if (values.address !== current.address) {
    profile.address = values.address;
  }
  if (values.contact !== current.contact) {
    profile.contact = values.contact;
  }
  if (values.contactEmail !== current.contactEmail) {
    profile.contactEmail = values.contactEmail === "" ? null : values.contactEmail;
  }
  if (values.description !== current.description) {
    profile.description = values.description === "" ? null : values.description;
  }
  if (values.mapsUrl !== current.mapsUrl) {
    profile.mapsUrl = values.mapsUrl === "" ? null : values.mapsUrl;
  }
  return {
    profile: Object.keys(profile).length > 0 ? profile : null,
    setup: values.timing !== current.timing ? { timing: values.timing } : null,
  };
}

/** Labels of the required details still empty. The optional fields are never required to submit. */
export function missingGymFields(gym: Gym): string[] {
  const fields: [string, string | null][] = [
    ["Name", gym.gymName],
    ["Logo", hasUploadedLogo(gym.logoValue) ? gym.logoValue : null],
    ["Address", gym.address],
    ["Contact", gym.contact],
    ["Opening hours", gym.timing],
  ];
  return fields.filter(([, value]) => value === null || value.length === 0).map(([label]) => label);
}

/**
 * Submit for approval is offered only while setup is in progress.
 * It stays disabled until every required detail is present. Pending and active gyms have no action.
 */
export function submitApprovalAction(status: GymStatus, missingCount: number): { shown: boolean; enabled: boolean } {
  if (status !== GYM_STATUS.SETUP_IN_PROGRESS) {
    return { shown: false, enabled: false };
  }
  return { shown: true, enabled: missingCount === 0 };
}
