import { isGymEmail } from "@/features/gym-setup";
import { API_MESSAGES } from "@/constants/api-messages";
import type { WebsiteSettings, WebsiteSettingsUpdate } from "@/features/platform-website/types/website";
import type { WebsiteTemplate } from "@/types/gym-website-host";

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TEMPLATE_CODE = /^[a-z][a-z0-9_]{0,31}$/;
const RESERVED_SUBDOMAINS = new Set(["www", "api", "admin", "app", "mail", "static", "cdn"]);
const INVALID = API_MESSAGES.websiteValuesInvalid;

export function normalizeHostname(value: string): string {
  return value.trim().toLowerCase().replace(/\.$/, "");
}

export function isHostname(value: string): boolean {
  if (/[:/\\\s]/.test(value)) {
    return false;
  }
  const domain = normalizeHostname(value);
  const labels = domain.split(".");
  return labels.length >= 2 && domain.length <= 253 && labels.every((label) => LABEL.test(label));
}

export function isSubdomainLabel(value: string): boolean {
  return LABEL.test(value) && !RESERVED_SUBDOMAINS.has(value);
}

export function isTemplateCode(value: string): boolean {
  return TEMPLATE_CODE.test(value);
}

export function isSiteName(value: string): boolean {
  return value.length >= 1 && value.length <= 80 && /[^\s]/.test(value);
}

export function settingsPatch(
  values: { apexDomain: string; siteName: string; supportEmail: string },
  current: WebsiteSettings,
): WebsiteSettingsUpdate | { error: string } {
  const patch: WebsiteSettingsUpdate = {};
  const apex = values.apexDomain.trim().length === 0 ? null : normalizeHostname(values.apexDomain);
  if (apex !== current.apexDomain) {
    if (apex !== null && !isHostname(values.apexDomain)) {
      return { error: INVALID };
    }
    patch.apexDomain = apex;
  }
  if (values.siteName !== current.siteName) {
    if (!isSiteName(values.siteName)) {
      return { error: INVALID };
    }
    patch.siteName = values.siteName;
  }
  const email = values.supportEmail.length === 0 ? null : values.supportEmail;
  if (email !== current.supportEmail) {
    if (email !== null && !isGymEmail(email)) {
      return { error: INVALID };
    }
    patch.supportEmail = email;
  }
  return Object.keys(patch).length > 0 ? patch : { error: "No changes to save." };
}

export function subdomainValue(value: string): string | null | { error: string } {
  const label = value.trim().toLowerCase();
  if (label.length === 0) {
    return null;
  }
  if (!isSubdomainLabel(label)) {
    return { error: INVALID };
  }
  return label;
}

export function customDomainValue(value: string, apexDomain: string | null): string | { error: string } {
  if (!isHostname(value)) {
    return { error: INVALID };
  }
  const domain = normalizeHostname(value);
  if (apexDomain !== null && (domain === apexDomain || domain.endsWith(`.${apexDomain}`))) {
    return { error: INVALID };
  }
  return domain;
}

/** Active templates, plus the gym's current template when that template is no longer active. */
export function templateChoices(
  templates: readonly WebsiteTemplate[],
  currentCode: string | null,
): WebsiteTemplate[] {
  const active = templates.filter((template) => template.isActive);
  const current = templates.find((template) => template.code === currentCode);
  if (current && !current.isActive) {
    return [current, ...active];
  }
  return active;
}

export function includesCustomDomain(featureFlags: readonly string[] | undefined): boolean {
  return featureFlags?.includes("custom_domain") ?? false;
}

export function sslLabel(status: string): string {
  if (status === "unavailable") {
    return "Unavailable";
  }
  if (status === "pending") {
    return "Pending";
  }
  if (status === "active") {
    return "Active";
  }
  if (status === "none") {
    return "None";
  }
  return status;
}
