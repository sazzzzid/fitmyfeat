export const THEMES = ["light", "dark", "system"] as const;

export type Theme = (typeof THEMES)[number];

/** Dark is Shark's primary experience. */
export const DEFAULT_THEME: Theme = "dark";

export const THEME_STORAGE_KEY = "shark.theme";
