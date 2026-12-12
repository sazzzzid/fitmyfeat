// Imported by next.config.ts, so this file uses no `@/` imports.

export interface HeaderPair {
  key: string;
  value: string;
}

export interface HeaderRule {
  source: string;
  headers: HeaderPair[];
}

export interface SecurityHeaderInput {
  /** NEXT_PUBLIC_API_URL. Its origin is allowed for fetch and images (logos, member photos). */
  apiUrl: string | undefined;
  /** HSTS is sent only from a production build. */
  production: boolean;
  /** React needs eval in development for error stacks. */
  development: boolean;
  /** CSP_MODE. Only "enforce" blocks; anything else sends Content-Security-Policy-Report-Only. */
  cspMode: string | undefined;
}

export function apiOrigin(apiUrl: string | undefined): string | null {
  if (!apiUrl) {
    return null;
  }
  try {
    return new URL(apiUrl).origin;
  } catch {
    return null;
  }
}

/**
 * `script-src` allows inline scripts and has no nonce. With cacheComponents and partial
 * prerendering, Next.js serves prerendered HTML whose inline scripts carry no request nonce,
 * so a nonce policy would block hydration. External scripts are still limited to this origin,
 * and eval is blocked outside development.
 */
export function contentSecurityPolicy(input: { apiOrigin: string | null; development: boolean }): string {
  const api = input.apiOrigin ? ` ${input.apiOrigin}` : "";
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${input.development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${api}`,
    "font-src 'self'",
    `connect-src 'self'${api}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  return directives.join("; ");
}

export function securityHeaders(input: SecurityHeaderInput): HeaderPair[] {
  const csp = contentSecurityPolicy({ apiOrigin: apiOrigin(input.apiUrl), development: input.development });
  const headers: HeaderPair[] = [
    {
      key: input.cspMode === "enforce" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only",
      value: csp,
    },
    // frame-ancestors is not enforced in report-only mode, so this keeps framing blocked.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // No screen uses the camera, microphone, or location.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
  if (input.production) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" });
  }
  return headers;
}

/** For next.config `headers()`. A later rule overrides the same key from an earlier one. */
export function securityHeaderRules(input: SecurityHeaderInput): HeaderRule[] {
  return [
    { source: "/:path*", headers: securityHeaders(input) },
    // The reset link carries its token in the query string. It must not leak through Referer.
    { source: "/reset-password", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
  ];
}
