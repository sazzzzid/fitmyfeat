import { execSync } from "node:child_process";
import type { NextConfig } from "next";
import { securityHeaderRules } from "./lib/security-headers";

/** The deployed commit, shown by /api/health and the admin footer. */
function appVersion(): string {
  if (process.env.GITHUB_SHA) {
    return process.env.GITHUB_SHA;
  }
  try {
    return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion(),
  },
  experimental: {
    // Only `next dev` uses this. It stays out of production builds.
    agentFeedback: process.env.NODE_ENV !== "production",
  },
  // Every route gets a prerendered shell and request data streams in behind <Suspense>.
  cacheComponents: true,
  // Links prefetch only the static shell of the next route. Requires cacheComponents.
  partialPrefetching: true,
  async headers() {
    return securityHeaderRules({
      apiUrl: process.env.NEXT_PUBLIC_API_URL,
      production: process.env.NODE_ENV === "production",
      development: process.env.NODE_ENV === "development",
      cspMode: process.env.CSP_MODE,
    });
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
