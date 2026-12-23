"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { settingsPatch } from "@/features/platform-website/components/website-form";
import { FormField } from "@/components/layout/form-field";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { platformWebsiteKeys } from "@/features/platform-website/api/platform-website.keys";
import { updateWebsiteSettings } from "@/features/platform-website/api/websites.fetchers";
import type { WebsiteSettings } from "@/features/platform-website/types/website";
import { useGymHostnames, useWebsiteSettings } from "@/features/platform-website/api/platform-website.hooks";

export function WebsiteSettingsForm() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <WebsiteSettingsBody />
    </Suspense>
  );
}

function WebsiteSettingsBody() {
  const { cursor, setCursor } = useListCursor();
  const settings = useWebsiteSettings();
  const hostnames = useGymHostnames(cursor);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
        <h2 className="text-base font-semibold">SaaS domain</h2>
        {settings.isPending ? <LoadingBlock /> : null}
        {settings.isError ? <ErrorBlock message={getErrorMessage(settings.error)} onRetry={() => void settings.refetch()} /> : null}
        {settings.data ? <SettingsFields key={JSON.stringify(settings.data)} settings={settings.data} /> : null}
      </section>
      <HostnameDiagram
        apexDomain={settings.data?.apexDomain ?? null}
        loading={hostnames.isPending}
        error={hostnames.isError ? getErrorMessage(hostnames.error) : null}
        onRetry={() => void hostnames.refetch()}
        gyms={hostnames.data?.gyms ?? []}
        cursor={cursor}
        nextCursor={hostnames.data?.nextCursor ?? null}
        onFirst={() => setCursor(null)}
        onNext={() => setCursor(hostnames.data?.nextCursor ?? null)}
      />
    </div>
  );
}

function SettingsFields({ settings }: { settings: WebsiteSettings }) {
  const queryClient = useQueryClient();
  const [apexDomain, setApexDomain] = useState(settings.apexDomain ?? "");
  const [siteName, setSiteName] = useState(settings.siteName);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const patch = settingsPatch({ apexDomain, siteName, supportEmail }, settings);
        if ("error" in patch) {
          setMessage(patch.error);
          return;
        }
        setPending(true);
        setMessage(null);
        void updateWebsiteSettings(patch)
          .then(async () => {
            toast.add({ title: "Website settings saved", type: "success" });
            await queryClient.invalidateQueries({ queryKey: platformWebsiteKeys.websiteSettings });
            await queryClient.invalidateQueries({ queryKey: platformWebsiteKeys.websiteHostnames });
          })
          .catch((error: unknown) => setMessage(getErrorMessage(error)))
          .finally(() => setPending(false));
      }}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField id="apex-domain" label="Apex domain" value={apexDomain} autoComplete="off" placeholder="your.com" onChange={(event) => setApexDomain(event.target.value)} />
      <FormField id="site-name" label="Site name" value={siteName} onChange={(event) => setSiteName(event.target.value)} />
      <FormField id="support-email" label="Support email" type="email" value={supportEmail} autoComplete="off" onChange={(event) => setSupportEmail(event.target.value)} />
      <Button type="submit" disabled={pending}>{pending ? "Saving" : "Save settings"}</Button>
    </form>
  );
}

function HostnameDiagram({
  apexDomain,
  gyms,
  loading,
  error,
  onRetry,
  cursor,
  nextCursor,
  onFirst,
  onNext,
}: {
  apexDomain: string | null;
  gyms: { id: string; gymName: string | null; hostname: string | null }[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  cursor: string;
  nextCursor: string | null;
  onFirst: () => void;
  onNext: () => void;
}) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <div>
        <h2 className="text-base font-semibold">Gym hostnames</h2>
        <p className="mt-1 text-sm text-muted-foreground">{apexDomain ?? "No SaaS domain"}</p>
      </div>
      {loading ? <p className="text-sm text-muted-foreground">Loading gym hostnames.</p> : null}
      {error ? <ErrorBlock message={error} onRetry={onRetry} /> : null}
      {!loading && !error && gyms.length === 0 ? <p className="text-sm text-muted-foreground">No gym hostnames.</p> : null}
      {gyms.length > 0 ? (
        <ul className="text-sm">
          {gyms.map((gym) => (
            <li key={gym.id} className="flex items-start justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <span className="font-medium">{gym.gymName && gym.gymName.length > 0 ? gym.gymName : "Unnamed gym"}</span>
              <span className="text-right text-muted-foreground">{gym.hostname ?? "No hostname"}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <PageControls cursor={cursor} nextCursor={nextCursor} onFirst={onFirst} onNext={onNext} />
    </section>
  );
}
