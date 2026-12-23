import type { GymWebsite } from "@/types/gym-website-host";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "app",
  "admin",
  "api",
  "stage-api",
  "staging",
  "staging-api",
  "app-stage",
  "admin-stage",
  "mail",
  "static",
  "cdn",
]);

/** The parent domains the web app is served under. Gym sites are subdomains of these. */
export function siteApexDomains(): string[] {
  return [process.env.SITE_APEX_DOMAIN ?? "fitmyfeat.com", "localhost"];
}

/** `dolewalagym.fitmyfeat.com` or `dolewalagym.localhost:3001` gives `dolewalagym`; app and admin hosts give null. */
export function gymSubdomain(host: string | null | undefined, apexDomains: readonly string[]): string | null {
  const hostname = (host ?? "").split(":")[0]?.toLowerCase() ?? "";
  for (const apex of apexDomains) {
    if (!hostname.endsWith(`.${apex}`)) {
      continue;
    }
    const label = hostname.slice(0, -apex.length - 1);
    if (/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label) && !RESERVED_SUBDOMAINS.has(label)) {
      return label;
    }
  }
  return null;
}

/** On a local app the link is `http://{subdomain}.localhost:{port}`, otherwise `https://{hostname}`. */
export function gymSiteUrl(
  website: Pick<GymWebsite, "subdomain" | "hostname">,
  location: Pick<Location, "hostname" | "port" | "protocol">,
): string | null {
  if (!website.subdomain) {
    return null;
  }
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
    return `${location.protocol}//${website.subdomain}.localhost${location.port ? `:${location.port}` : ""}`;
  }
  return website.hostname ? `https://${website.hostname}` : null;
}

export function isGymSiteLive(website: Pick<GymWebsite, "published" | "subdomainActive">): boolean {
  return website.published && website.subdomainActive;
}
