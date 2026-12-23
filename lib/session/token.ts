/**
 * Keys older clients used for the access token. The browser session is now only the
 * HttpOnly cookie, so these are removed and never written.
 */
export const LEGACY_TOKEN_KEYS = ["fitmyfeat.access-token", "shark.access-token"] as const;

function storages(): Storage[] {
  if (typeof window === "undefined") {
    return [];
  }
  return [window.localStorage, window.sessionStorage];
}

export function dropLegacyTokens(): void {
  for (const storage of storages()) {
    for (const key of LEGACY_TOKEN_KEYS) {
      try {
        storage.removeItem(key);
      } catch {
        // Storage can be blocked. There is nothing to remove then.
      }
    }
  }
}
