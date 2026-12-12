export interface HealthReport {
  version: string;
  apiReachable: boolean;
}

export const API_PROBE_TIMEOUT_MS = 3000;

/** The full commit from the build. "unknown" outside git and CI. */
export function appVersion(): string {
  return process.env.NEXT_PUBLIC_APP_VERSION ?? "unknown";
}

/** The first 7 characters, for the footer. */
export function shortVersion(version: string): string {
  return /^[0-9a-f]{8,}$/i.test(version) ? version.slice(0, 7) : version;
}

/**
 * Any HTTP answer from GET /auth/me counts as reachable, including the 401 an anonymous call gets.
 * Only a network failure or the timeout counts as unreachable.
 */
export async function probeApi(
  apiUrl: string | undefined,
  load: typeof fetch = fetch,
  timeoutMs = API_PROBE_TIMEOUT_MS,
): Promise<boolean> {
  if (!apiUrl) {
    return false;
  }
  try {
    await load(`${apiUrl.replace(/\/$/, "")}/auth/me`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return true;
  } catch {
    return false;
  }
}

export async function healthReport(apiUrl: string | undefined, load: typeof fetch = fetch): Promise<HealthReport> {
  return { version: appVersion(), apiReachable: await probeApi(apiUrl, load) };
}
