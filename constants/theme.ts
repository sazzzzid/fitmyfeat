export const THEMES = ["light", "dark", "system"] as const;

export type Theme = (typeof THEMES)[number];

/** Dark is FitMyFeat's primary experience. */
export const DEFAULT_THEME: Theme = "dark";

export const THEME_STORAGE_KEY = "fitmyfeat.theme";

/** Read only, so a theme saved before the rename still applies. */
export const LEGACY_THEME_STORAGE_KEY = "shark.theme";
