import { describe, expect, it } from "vitest";
import { apiOrigin, contentSecurityPolicy, securityHeaderRules, securityHeaders } from "@/lib/security-headers";

const base = { apiUrl: "https://api.fitmyfeat.com/v1", production: true, development: false, cspMode: "enforce" };

function header(headers: { key: string; value: string }[], key: string): string | undefined {
  return headers.find((item) => item.key === key)?.value;
}

describe("apiOrigin", () => {
  it("keeps only the origin and ignores a missing or broken URL", () => {
    expect(apiOrigin("https://api.fitmyfeat.com/v1")).toBe("https://api.fitmyfeat.com");
    expect(apiOrigin(undefined)).toBeNull();
    expect(apiOrigin("not a url")).toBeNull();
  });
});

describe("contentSecurityPolicy", () => {
  it("allows the API origin for fetch and images only", () => {
    const csp = contentSecurityPolicy({ apiOrigin: "https://api.fitmyfeat.com", development: false });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("connect-src 'self' https://api.fitmyfeat.com");
    expect(csp).toContain("img-src 'self' data: blob: https://api.fitmyfeat.com");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("adds eval only in development", () => {
    expect(contentSecurityPolicy({ apiOrigin: null, development: true })).toContain("'unsafe-eval'");
  });
});

describe("securityHeaders", () => {
  it("sends every header from a production build", () => {
    const headers = securityHeaders(base);
    expect(header(headers, "Content-Security-Policy")).toContain("default-src 'self'");
    expect(header(headers, "Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains; preload");
    expect(header(headers, "X-Content-Type-Options")).toBe("nosniff");
    expect(header(headers, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(header(headers, "Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(header(headers, "X-Frame-Options")).toBe("DENY");
  });

  it("reports only unless CSP_MODE is enforce", () => {
    const headers = securityHeaders({ ...base, cspMode: undefined });
    expect(header(headers, "Content-Security-Policy")).toBeUndefined();
    expect(header(headers, "Content-Security-Policy-Report-Only")).toContain("default-src 'self'");
  });

  it("leaves HSTS out of development", () => {
    expect(header(securityHeaders({ ...base, production: false, development: true }), "Strict-Transport-Security")).toBeUndefined();
  });
});

describe("securityHeaderRules", () => {
  it("applies to every path and sends no referrer from the reset page", () => {
    const rules = securityHeaderRules(base);
    expect(rules[0]?.source).toBe("/:path*");
    const reset = rules.find((rule) => rule.source === "/reset-password");
    expect(header(reset?.headers ?? [], "Referrer-Policy")).toBe("no-referrer");
    expect(rules.indexOf(reset ?? rules[0]!)).toBeGreaterThan(0);
  });
});
