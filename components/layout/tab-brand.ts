import { ROLES } from "@/constants/permissions";
import { gymInitials } from "@/components/owner/gym-identity";

export const PLATFORM_NAME = "FitMyFeat";
export const PLATFORM_ICON = "/shark-logo.png";
/** Shown until the signed-in role is known, so the browser default never appears. */
export const BLANK_ICON = "/favicon.ico";

/** A square tab icon with the gym's initials, used when the gym has no uploaded logo. */
export function initialsIcon(initials: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#111414"/><text x="32" y="42" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="600" fill="#f5f5f5">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Super admin tabs use the platform mark. A gym owner uses the gym name and logo.
 * Other roles are left unchanged. `null` while the owner's gym is still loading.
 */
export function documentBrand(input: {
  role: string;
  gymSettled: boolean;
  gymName: string | null;
  logoUrl: string | null;
}): { title: string; icon: string } | null {
  if (input.role === ROLES.SUPER_ADMIN) {
    return { title: PLATFORM_NAME, icon: PLATFORM_ICON };
  }
  if (input.role !== ROLES.GYM_OWNER || !input.gymSettled) {
    return null;
  }
  const title = input.gymName?.trim() || "Unnamed gym";
  return { title, icon: input.logoUrl ?? initialsIcon(gymInitials(input.gymName)) };
}
