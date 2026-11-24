const STORAGE_KEY = "shark.access-token";

export function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(STORAGE_KEY);
}

export function saveToken(accessToken: string): void {
  window.localStorage.setItem(STORAGE_KEY, accessToken);
}

export function removeToken(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(STORAGE_KEY);
}
