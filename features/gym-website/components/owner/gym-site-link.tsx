"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { StatusText } from "@/components/layout/status-text";
import { buttonVariants } from "@/components/ui/button";
import { gymSiteUrl, isGymSiteLive } from "@/lib/gym-host";
import type { GymWebsite } from "@/types/gym-website-host";

const noSubscribe = () => () => {};

export function GymSiteLink({ website }: { website: Pick<GymWebsite, "subdomain" | "hostname" | "published" | "subdomainActive"> }) {
  const url = useSyncExternalStore(
    noSubscribe,
    () => gymSiteUrl(website, window.location),
    () => null,
  );
  const live = isGymSiteLive(website);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3">
      <div className="min-w-0 space-y-0.5">
        <p className="truncate text-sm font-medium">{url ? url.replace(/^https?:\/\//, "") : "No subdomain yet"}</p>
        <p className="text-xs text-muted-foreground">
          <StatusText tone={live ? "success" : "muted"} label={live ? "Live" : "Not live"} className="text-xs" />
          {live ? null : website.published ? " · Subdomain is not active" : " · Not published"}
        </p>
      </div>
      {url && live ? (
        <a href={url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ExternalLinkIcon aria-hidden />
          Visit site
        </a>
      ) : null}
    </div>
  );
}
