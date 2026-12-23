import type {
  GymBranchRequest,
  GymConfiguration,
  GymConfigurationUpdate,
  GymHolidayRequest,
} from "@/features/gym-setup/types/gym-configuration";

export const CONFIG_INVALID = "Gym configuration is not valid";
export const NO_CHANGES = "No changes to save.";

const COLOR = /^#[0-9a-f]{6}$/i;
const CLOCK = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const FACILITY = /^[\w .,&-]{1,40}$/;
const SETTING_KEY = /^[a-z0-9_]{1,40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface SettingDraft {
  key: string;
  value: string;
}

export interface ConfigurationDraft {
  phone: string;
  publicEmail: string;
  openingTime: string;
  closingTime: string;
  primaryColor: string;
  accentColor: string;
  policies: string;
  facilities: string[];
  settings: SettingDraft[];
}

export function draftFromConfiguration(configuration: GymConfiguration): ConfigurationDraft {
  return {
    phone: configuration.phone ?? "",
    publicEmail: configuration.publicEmail ?? "",
    openingTime: configuration.openingTime ?? "",
    closingTime: configuration.closingTime ?? "",
    primaryColor: configuration.primaryColor,
    accentColor: configuration.accentColor,
    policies: configuration.policies ?? "",
    facilities: [...configuration.facilities],
    settings: Object.entries(configuration.settings).map(([key, value]) => ({ key, value })),
  };
}

export function configurationPatch(
  draft: ConfigurationDraft,
  current: GymConfiguration,
): GymConfigurationUpdate | { error: string } {
  const patch: GymConfigurationUpdate = {};
  const phone = nullableText(draft.phone, current.phone, (value) => value.length <= 40 && /\S/.test(value));
  if (phone === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (phone !== "same") {
    patch.phone = phone;
  }
  const email = nullableText(draft.publicEmail, current.publicEmail, isEmail);
  if (email === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (email !== "same") {
    patch.publicEmail = email;
  }
  const opening = nullableText(draft.openingTime, current.openingTime, (value) => CLOCK.test(value));
  if (opening === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (opening !== "same") {
    patch.openingTime = opening;
  }
  const closing = nullableText(draft.closingTime, current.closingTime, (value) => CLOCK.test(value));
  if (closing === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (closing !== "same") {
    patch.closingTime = closing;
  }
  const primary = colorChange(draft.primaryColor, current.primaryColor);
  if (primary === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (primary !== "same") {
    patch.primaryColor = primary;
  }
  const accent = colorChange(draft.accentColor, current.accentColor);
  if (accent === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (accent !== "same") {
    patch.accentColor = accent;
  }
  const policies = nullableText(draft.policies, current.policies, (value) => value.length <= 4000 && /\S/.test(value));
  if (policies === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (policies !== "same") {
    patch.policies = policies;
  }
  if (!sameList(draft.facilities, current.facilities)) {
    if (!validFacilities(draft.facilities)) {
      return { error: CONFIG_INVALID };
    }
    patch.facilities = draft.facilities;
  }
  const settings = settingsChange(draft.settings, current.settings);
  if (settings === "invalid") {
    return { error: CONFIG_INVALID };
  }
  if (settings !== "same") {
    patch.settings = settings;
  }
  if (Object.keys(patch).length === 0) {
    return { error: NO_CHANGES };
  }
  return patch;
}

export function holidayBody(input: {
  name: string;
  holidayOn: string;
  note: string;
}): GymHolidayRequest | { error: string } {
  if (!isText(input.name, 80) || !isHolidayDate(input.holidayOn)) {
    return { error: CONFIG_INVALID };
  }
  const body: GymHolidayRequest = { name: input.name, holidayOn: input.holidayOn };
  if (input.note.length > 0) {
    if (!isText(input.note, 200)) {
      return { error: CONFIG_INVALID };
    }
    body.note = input.note;
  }
  return body;
}

export function branchBody(input: {
  name: string;
  address: string;
  phone: string;
  isPrimary: boolean;
}): GymBranchRequest | { error: string } {
  if (!isText(input.name, 80) || !isText(input.address, 200)) {
    return { error: CONFIG_INVALID };
  }
  const body: GymBranchRequest = { name: input.name, address: input.address, isPrimary: input.isPrimary };
  if (input.phone.length > 0) {
    if (!isText(input.phone, 40)) {
      return { error: CONFIG_INVALID };
    }
    body.phone = input.phone;
  }
  return body;
}

export function branchesIncluded(maxBranches: number | null): boolean {
  return maxBranches !== 0;
}

function nullableText(
  draft: string,
  current: string | null,
  valid: (value: string) => boolean,
): string | null | "same" | "invalid" {
  if (draft.length === 0) {
    return current === null ? "same" : null;
  }
  if (!valid(draft)) {
    return "invalid";
  }
  return draft === current ? "same" : draft;
}

function colorChange(draft: string, current: string): string | "same" | "invalid" {
  if (!COLOR.test(draft)) {
    return "invalid";
  }
  const stored = draft.toLowerCase();
  return stored === current.toLowerCase() ? "same" : stored;
}

function validFacilities(facilities: string[]): boolean {
  if (facilities.length > 30) {
    return false;
  }
  if (facilities.some((item) => !FACILITY.test(item) || !/\S/.test(item))) {
    return false;
  }
  return new Set(facilities).size === facilities.length;
}

function settingsChange(
  draft: SettingDraft[],
  current: Record<string, string>,
): Record<string, string> | "same" | "invalid" {
  const filled = draft.filter((row) => row.key.length > 0 || row.value.length > 0);
  if (filled.length > 20) {
    return "invalid";
  }
  const settings: Record<string, string> = {};
  for (const row of filled) {
    if (!SETTING_KEY.test(row.key) || row.value.length < 1 || row.value.length > 200 || row.key in settings) {
      return "invalid";
    }
    settings[row.key] = row.value;
  }
  return sameRecord(settings, current) ? "same" : settings;
}

function sameList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

function sameRecord(left: Record<string, string>, right: Record<string, string>): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return leftKeys.length === rightKeys.length && leftKeys.every((key) => left[key] === right[key]);
}

function isEmail(value: string): boolean {
  if (value.length < 3 || value.length > 254 || /[ \t\r\n]/.test(value)) {
    return false;
  }
  const at = value.indexOf("@");
  return at > 0 && at < value.length - 1 && value.indexOf("@", at + 1) === -1;
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}

function isHolidayDate(value: string): boolean {
  if (!DATE.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
