const MEMORY_KEY = "fitmyfeat.access-token";

let memory: string | null = null;

function browserStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.sessionStorage;
}

/** The sign-in body token. The HttpOnly cookie is never read here. */
export function getAccessToken(): string | null {
  if (memory) {
    return memory;
  }
  const stored = browserStorage()?.getItem(MEMORY_KEY) ?? null;
  memory = stored && stored.length > 0 ? stored : null;
  return memory;
}

export function setAccessToken(token: string): void {
  memory = token;
  browserStorage()?.setItem(MEMORY_KEY, token);
}

export function clearAccessToken(): void {
  memory = null;
  browserStorage()?.removeItem(MEMORY_KEY);
}
