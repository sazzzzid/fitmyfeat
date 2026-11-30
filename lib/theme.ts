import { DEFAULT_THEME, LEGACY_THEME_STORAGE_KEY, THEME_STORAGE_KEY, THEMES, type Theme } from "@/constants/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

/**
 * Runs in <head> before first paint, so a saved theme never flashes.
 * It must apply the same rule as applyTheme below.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})||localStorage.getItem(${JSON.stringify(LEGACY_THEME_STORAGE_KEY)});if(${JSON.stringify(THEMES)}.indexOf(t)<0)t=${JSON.stringify(DEFAULT_THEME)};document.documentElement.classList.toggle("dark",t==="dark"||(t==="system"&&matchMedia(${JSON.stringify(DARK_QUERY)}).matches))}catch(e){}})()`;

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

export function getStoredTheme(): Theme {
  try {
    const value =
      window.localStorage.getItem(THEME_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    return isTheme(value) ? value : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(theme: Theme): void {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function setTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
  } catch {
    // Storage can be blocked. The theme still applies until the next load.
  }
  // Without this, elements with transition-colors fade while the rest snaps.
  const pause = document.createElement("style");
  pause.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(pause);
  applyTheme(theme);
  window.getComputedStyle(document.body).getPropertyValue("opacity");
  window.setTimeout(() => pause.remove(), 1);
  listeners.forEach((listener) => listener());
}

/** For useSyncExternalStore: this tab's changes and other tabs' changes. */
export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Keeps <html> in sync when the OS theme or another tab changes. */
export function watchTheme(): () => void {
  const media = window.matchMedia(DARK_QUERY);
  const sync = () => applyTheme(getStoredTheme());
  media.addEventListener("change", sync);
  window.addEventListener("storage", sync);
  return () => {
    media.removeEventListener("change", sync);
    window.removeEventListener("storage", sync);
  };
}
