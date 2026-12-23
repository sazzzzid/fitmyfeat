import type { PlatformSettings, PlatformSettingsUpdate } from "@/features/platform-settings/types/platform-settings";

export const SETTINGS_INVALID = "Platform settings are not valid";
const MIB = 1024 * 1024;

export interface SettingsDraft {
  platformName: string;
  supportEmail: string;
  webUrl: string;
  appUrl: string;
  environmentLabel: "staging" | "production";
  allowRegistration: boolean;
  sessionMinutes: string;
  otpEnabled: boolean;
  otpLength: string;
  otpTtlMinutes: string;
  emailEnabled: boolean;
  emailProvider: "none" | "resend";
  emailFrom: string;
  smsEnabled: boolean;
  smsProvider: "none" | "msg91";
  smsSenderId: string;
  notifyByEmail: boolean;
  notifyBySms: boolean;
  maxUploadMib: string;
  apiVersion: string;
  rateLimitPerMinute: string;
  maintenance: boolean;
  maintenanceMessage: string;
  locale: "en" | "hi";
  timeZone: string;
  brandName: string;
  primaryColor: string;
}

export function formatMib(bytes: number): string {
  return (bytes / MIB).toFixed(6).replace(/\.?0+$/, "");
}

export function draftFromSettings(settings: PlatformSettings): SettingsDraft {
  return {
    platformName: settings.platformName,
    supportEmail: settings.supportEmail ?? "",
    webUrl: settings.webUrl ?? "",
    appUrl: settings.appUrl ?? "",
    environmentLabel: settings.environmentLabel,
    allowRegistration: settings.allowRegistration,
    sessionMinutes: String(settings.sessionMinutes),
    otpEnabled: settings.otpEnabled,
    otpLength: String(settings.otpLength),
    otpTtlMinutes: String(settings.otpTtlMinutes),
    emailEnabled: settings.emailEnabled,
    emailProvider: settings.emailProvider,
    emailFrom: settings.emailFrom ?? "",
    smsEnabled: settings.smsEnabled,
    smsProvider: settings.smsProvider,
    smsSenderId: settings.smsSenderId ?? "",
    notifyByEmail: settings.notifyByEmail,
    notifyBySms: settings.notifyBySms,
    maxUploadMib: formatMib(settings.maxUploadBytes),
    apiVersion: settings.apiVersion,
    rateLimitPerMinute: String(settings.rateLimitPerMinute),
    maintenance: settings.maintenance,
    maintenanceMessage: settings.maintenanceMessage,
    locale: settings.locale,
    timeZone: settings.timeZone,
    brandName: settings.brandName,
    primaryColor: settings.primaryColor,
  };
}

export function isColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

export function settingsPatch(draft: SettingsDraft, current: PlatformSettings): PlatformSettingsUpdate | { error: string } {
  const patch: PlatformSettingsUpdate = {};
  if (draft.platformName !== current.platformName) {
    if (!isName(draft.platformName)) {
      return { error: SETTINGS_INVALID };
    }
    patch.platformName = draft.platformName;
  }
  if (assignNullable(patch, "supportEmail", draft.supportEmail, current.supportEmail, isEmail)) {
    return { error: SETTINGS_INVALID };
  }
  if (assignNullable(patch, "webUrl", draft.webUrl, current.webUrl, isUrl)) {
    return { error: SETTINGS_INVALID };
  }
  if (assignNullable(patch, "appUrl", draft.appUrl, current.appUrl, isUrl)) {
    return { error: SETTINGS_INVALID };
  }
  if (draft.environmentLabel !== current.environmentLabel) {
    patch.environmentLabel = draft.environmentLabel;
  }
  assignBoolean(patch, "allowRegistration", draft.allowRegistration, current.allowRegistration);
  if (assignInteger(patch, "sessionMinutes", draft.sessionMinutes, current.sessionMinutes, 5, 1440)) {
    return { error: SETTINGS_INVALID };
  }
  assignBoolean(patch, "otpEnabled", draft.otpEnabled, current.otpEnabled);
  if (assignInteger(patch, "otpLength", draft.otpLength, current.otpLength, 4, 8)) {
    return { error: SETTINGS_INVALID };
  }
  if (assignInteger(patch, "otpTtlMinutes", draft.otpTtlMinutes, current.otpTtlMinutes, 1, 60)) {
    return { error: SETTINGS_INVALID };
  }
  assignBoolean(patch, "emailEnabled", draft.emailEnabled, current.emailEnabled);
  if (draft.emailProvider !== current.emailProvider) {
    patch.emailProvider = draft.emailProvider;
  }
  if (assignNullable(patch, "emailFrom", draft.emailFrom, current.emailFrom, isEmail)) {
    return { error: SETTINGS_INVALID };
  }
  assignBoolean(patch, "smsEnabled", draft.smsEnabled, current.smsEnabled);
  if (draft.smsProvider !== current.smsProvider) {
    patch.smsProvider = draft.smsProvider;
  }
  if (assignNullable(patch, "smsSenderId", draft.smsSenderId, current.smsSenderId, isSender)) {
    return { error: SETTINGS_INVALID };
  }
  assignBoolean(patch, "notifyByEmail", draft.notifyByEmail, current.notifyByEmail);
  assignBoolean(patch, "notifyBySms", draft.notifyBySms, current.notifyBySms);
  if (draft.maxUploadMib !== formatMib(current.maxUploadBytes)) {
    const bytes = parseMib(draft.maxUploadMib);
    if (bytes === null) {
      return { error: SETTINGS_INVALID };
    }
    if (bytes !== current.maxUploadBytes) {
      patch.maxUploadBytes = bytes;
    }
  }
  if (draft.apiVersion !== current.apiVersion) {
    if (!/^v\d{1,2}$/.test(draft.apiVersion)) {
      return { error: SETTINGS_INVALID };
    }
    patch.apiVersion = draft.apiVersion;
  }
  if (assignInteger(patch, "rateLimitPerMinute", draft.rateLimitPerMinute, current.rateLimitPerMinute, 0, 10000)) {
    return { error: SETTINGS_INVALID };
  }
  assignBoolean(patch, "maintenance", draft.maintenance, current.maintenance);
  if (draft.maintenanceMessage !== current.maintenanceMessage) {
    if (!isMessage(draft.maintenanceMessage)) {
      return { error: SETTINGS_INVALID };
    }
    patch.maintenanceMessage = draft.maintenanceMessage;
  }
  if (draft.locale !== current.locale) {
    patch.locale = draft.locale;
  }
  if (draft.timeZone !== current.timeZone) {
    if (!isTimeZone(draft.timeZone)) {
      return { error: SETTINGS_INVALID };
    }
    patch.timeZone = draft.timeZone;
  }
  if (draft.brandName !== current.brandName) {
    if (!isName(draft.brandName)) {
      return { error: SETTINGS_INVALID };
    }
    patch.brandName = draft.brandName;
  }
  if (draft.primaryColor.toLowerCase() !== current.primaryColor.toLowerCase()) {
    if (!isColor(draft.primaryColor)) {
      return { error: SETTINGS_INVALID };
    }
    patch.primaryColor = draft.primaryColor.toLowerCase();
  }
  return Object.keys(patch).length > 0 ? patch : { error: "No changes to save." };
}

function assignNullable(
  patch: PlatformSettingsUpdate,
  key: "supportEmail" | "webUrl" | "appUrl" | "emailFrom" | "smsSenderId",
  text: string,
  current: string | null,
  valid: (value: string) => boolean,
): boolean {
  const next = text.length === 0 ? null : text;
  if (next === current) {
    return false;
  }
  if (next !== null && !valid(next)) {
    return true;
  }
  patch[key] = next;
  return false;
}

function assignBoolean(
  patch: PlatformSettingsUpdate,
  key: "allowRegistration" | "otpEnabled" | "emailEnabled" | "smsEnabled" | "notifyByEmail" | "notifyBySms" | "maintenance",
  next: boolean,
  current: boolean,
): void {
  if (next !== current) {
    patch[key] = next;
  }
}

function assignInteger(
  patch: PlatformSettingsUpdate,
  key: "sessionMinutes" | "otpLength" | "otpTtlMinutes" | "rateLimitPerMinute",
  text: string,
  current: number,
  min: number,
  max: number,
): boolean {
  if (text === String(current)) {
    return false;
  }
  if (!/^\d+$/.test(text)) {
    return true;
  }
  const value = Number(text);
  if (value < min || value > max) {
    return true;
  }
  if (value !== current) {
    patch[key] = value;
  }
  return false;
}

function parseMib(text: string): number | null {
  if (!/^\d+(\.\d+)?$/.test(text)) {
    return null;
  }
  const bytes = Math.round(Number(text) * MIB);
  return bytes >= 1024 && bytes <= 20_000_000 ? bytes : null;
}

function isName(value: string): boolean {
  return value.length >= 1 && value.length <= 80 && /\S/.test(value);
}

function isMessage(value: string): boolean {
  return value.length >= 1 && value.length <= 200 && /\S/.test(value);
}

function isEmail(value: string): boolean {
  if (value.length < 3 || value.length > 254 || /[ \t\r\n]/.test(value)) {
    return false;
  }
  const at = value.indexOf("@");
  return at > 0 && at < value.length - 1 && value.indexOf("@", at + 1) === -1;
}

function isUrl(value: string): boolean {
  return /^https?:\/\/\S{1,180}$/.test(value);
}

function isSender(value: string): boolean {
  return /^[A-Za-z0-9]{1,11}$/.test(value);
}

function isTimeZone(value: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
