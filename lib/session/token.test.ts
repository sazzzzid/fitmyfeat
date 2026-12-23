import { afterEach, describe, expect, it, vi } from "vitest";
import { dropLegacyTokens, LEGACY_TOKEN_KEYS } from "@/lib/session/token";

function memoryStorage(seed: Record<string, string>): Storage {
  const values = new Map(Object.entries(seed));
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key);
    },
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("dropLegacyTokens", () => {
  it("removes both legacy token keys from local and session storage", () => {
    const seed = Object.fromEntries(LEGACY_TOKEN_KEYS.map((key) => [key, "old-token"]));
    const localStorage = memoryStorage({ ...seed, "fitmyfeat.theme": "dark" });
    const sessionStorage = memoryStorage(seed);
    vi.stubGlobal("window", { localStorage, sessionStorage });

    dropLegacyTokens();

    for (const key of LEGACY_TOKEN_KEYS) {
      expect(localStorage.getItem(key)).toBeNull();
      expect(sessionStorage.getItem(key)).toBeNull();
    }
    expect(localStorage.getItem("fitmyfeat.theme")).toBe("dark");
  });

  it("does nothing on the server", () => {
    expect(() => dropLegacyTokens()).not.toThrow();
  });
});
