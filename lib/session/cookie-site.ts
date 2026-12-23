function hostname(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * The server-side session check forwards the browser's cookies to the API, so the API cookie
 * must also reach the web host: the API must sit under one of the web app's parent domains and
 * set COOKIE_DOMAIN to that parent. Returns a problem to log, or null.
 */
export function cookieSiteProblem(apiUrl: string | undefined, apexDomains: readonly string[]): string | null {
  if (!apiUrl) {
    return "NEXT_PUBLIC_API_URL is not set.";
  }
  const host = hostname(apiUrl);
  if (!host) {
    return `NEXT_PUBLIC_API_URL is not a URL: ${apiUrl}`;
  }
  const shared = apexDomains.some((apex) => host === apex || host.endsWith(`.${apex}`));
  if (shared) {
    return null;
  }
  return `The API host ${host} is not under ${apexDomains.join(" or ")}. The session cookie cannot reach the web server, so the dashboard session check will fail. Serve the API from a subdomain of the web domain and set COOKIE_DOMAIN on the API.`;
}
