"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { currentEntitlement } from "@/components/admin/entitlement-actions";
import { customDomainValue, includesCustomDomain, sslLabel, subdomainValue, templateChoices } from "@/components/admin/website-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { GymSiteLink } from "@/components/layout/gym-site-link";
import { FormField } from "@/components/layout/form-field";
import { ErrorBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getOrganizationSubscriptions } from "@/lib/api/subscriptions";
import {
  activateOrganizationDomain,
  activateOrganizationSubdomain,
  deactivateOrganizationDomain,
  deactivateOrganizationSubdomain,
  getOrganizationWebsite,
  getWebsiteTemplates,
  removeOrganizationDomain,
  setOrganizationCustomDomain,
  setOrganizationSubdomain,
  updateOrganizationWebsite,
  verifyOrganizationDomain,
} from "@/lib/api/websites";
import type { DnsRecord, GymWebsite } from "@/types/website";

export function OrganizationWebsite({ organizationId, archived }: { organizationId: string; archived: boolean }) {
  const { can } = usePermissions();
  if (!can(PERMISSIONS.REVIEW_GYMS)) {
    return null;
  }
  return <GymWebsitePanel organizationId={organizationId} archived={archived} />;
}

function GymWebsitePanel({ organizationId, archived }: { organizationId: string; archived: boolean }) {
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const website = useQuery({
    queryKey: queryKeys.organizationWebsite(organizationId),
    queryFn: () => getOrganizationWebsite(organizationId),
  });
  const templates = useQuery({ queryKey: queryKeys.websiteTemplates, queryFn: getWebsiteTemplates });
  const subscriptions = useQuery({
    queryKey: queryKeys.organizationSubscriptions(organizationId),
    queryFn: () => getOrganizationSubscriptions(organizationId),
    enabled: can(PERMISSIONS.MANAGE_SUBSCRIPTIONS),
  });
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<GymWebsite>) {
    setPending(key);
    setMessage(null);
    try {
      const saved = await action();
      queryClient.setQueryData(queryKeys.organizationWebsite(organizationId), saved);
      await queryClient.invalidateQueries({ queryKey: queryKeys.websiteHostnames });
    } catch (error) {
      setMessage(error instanceof Error && error.message === API_MESSAGES.websiteValuesInvalid ? error.message : getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  if (website.isError) {
    return (
      <section className="mb-8 space-y-3">
        <h2 className="text-sm font-medium">Website</h2>
        <ErrorBlock message={getErrorMessage(website.error)} onRetry={() => void website.refetch()} />
      </section>
    );
  }
  if (!website.data) {
    return null;
  }

  const site = website.data;
  const current = currentEntitlement(subscriptions.data?.subscriptions ?? []);
  const customDomainIncluded = includesCustomDomain(current?.featureFlags);
  const choices = templateChoices(templates.data?.templates ?? [], site.templateCode);

  return (
    <section className="mb-6 space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Website</h2>
      <p className="text-sm">
        {site.published ? "Published" : "Unpublished"}
        {" · "}
        {site.hostname ?? "No hostname"}
        {" · Subdomain SSL "}
        {sslLabel(site.ssl.subdomain)}
        {" · Custom SSL "}
        {sslLabel(site.ssl.custom)}
      </p>
      <GymSiteLink website={site} />
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <SubdomainFields key={site.subdomain ?? "none"} site={site} archived={archived} pending={pending !== null} onRun={run} organizationId={organizationId} />
      {site.subdomainActive && site.dns.subdomain ? <DnsInstructions title="Subdomain DNS" records={[site.dns.subdomain]} /> : null}
      <CustomDomainFields
        key={site.customDomain ?? "none"}
        site={site}
        archived={archived}
        offerForm={customDomainIncluded}
        pending={pending !== null}
        onRun={run}
        organizationId={organizationId}
      />
      {site.dns.custom ? <DnsInstructions title="Custom domain DNS" records={[site.dns.custom.cname, site.dns.custom.txt]} /> : null}
      {archived ? null : (
        <div className="flex flex-wrap items-end gap-4">
          <Label className="flex h-9 items-center gap-2 text-sm font-normal">
            <Switch
              checked={site.published}
              disabled={pending !== null}
              aria-label="Published"
              onCheckedChange={(checked) => {
                void run("published", () => updateOrganizationWebsite(organizationId, { published: checked === true }));
              }}
            />
            Published
          </Label>
          <div className="w-56">
            <ChoiceSelect
              id="website-template"
              label="Template"
              value={site.templateCode ?? "none"}
              items={[{ value: "none", label: "No template" }, ...choices.map((template) => ({ value: template.code, label: template.name }))]}
              disabled={pending !== null || templates.isPending}
              onChange={(value) => {
                void run("template", () => updateOrganizationWebsite(organizationId, { templateCode: value === "none" ? null : value }));
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
}

function SubdomainFields({
  site,
  archived,
  pending,
  organizationId,
  onRun,
}: {
  site: GymWebsite;
  archived: boolean;
  pending: boolean;
  organizationId: string;
  onRun: (key: string, action: () => Promise<GymWebsite>) => Promise<void>;
}) {
  const [subdomain, setSubdomain] = useState(site.subdomain ?? "");
  const locked = archived || site.subdomainActive;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-56">
        <FormField
          id="gym-subdomain"
          label="Subdomain"
          value={locked ? (site.subdomain ?? "") : subdomain}
          disabled={locked || pending}
          autoComplete="off"
          onChange={(event) => setSubdomain(event.target.value)}
        />
      </div>
      {archived ? null : (
        <>
          {site.subdomainActive ? null : (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                const value = subdomainValue(subdomain);
                if (typeof value === "object" && value !== null) {
                  void onRun("subdomain", () => Promise.reject(new Error(value.error)));
                  return;
                }
                void onRun("subdomain", () => setOrganizationSubdomain(organizationId, value));
              }}
            >
              Save subdomain
            </Button>
          )}
          {site.subdomainActive ? (
            <Button type="button" variant="outline" disabled={pending} onClick={() => void onRun("subdomain-off", () => deactivateOrganizationSubdomain(organizationId))}>
              Deactivate
            </Button>
          ) : (
            <Button
              type="button"
              disabled={pending || site.subdomain === null || site.apexDomain === null}
              onClick={() => void onRun("subdomain-on", () => activateOrganizationSubdomain(organizationId))}
            >
              Activate
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function CustomDomainFields({
  site,
  archived,
  offerForm,
  pending,
  organizationId,
  onRun,
}: {
  site: GymWebsite;
  archived: boolean;
  offerForm: boolean;
  pending: boolean;
  organizationId: string;
  onRun: (key: string, action: () => Promise<GymWebsite>) => Promise<void>;
}) {
  const [domain, setDomain] = useState(site.customDomain ?? "");
  if (archived) {
    return site.customDomain ? <p className="text-sm">Custom domain: {site.customDomain}</p> : null;
  }
  return (
    <div className="space-y-3">
      {offerForm ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-72">
            <FormField id="custom-domain" label="Custom domain" value={domain} autoComplete="off" onChange={(event) => setDomain(event.target.value)} />
          </div>
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              const value = customDomainValue(domain, site.apexDomain);
              if (typeof value === "object") {
                void onRun("domain", () => Promise.reject(new Error(value.error)));
                return;
              }
              void onRun("domain", () => setOrganizationCustomDomain(organizationId, value));
            }}
          >
            Save custom domain
          </Button>
        </div>
      ) : site.customDomain ? (
        <p className="text-sm">Custom domain: {site.customDomain}</p>
      ) : (
        <p className="text-sm text-muted-foreground">Custom domain is not included in the current plan.</p>
      )}
      {site.customDomain ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={pending} onClick={() => void onRun("verify", () => verifyOrganizationDomain(organizationId))}>
            Verify
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending || site.customVerifiedAt === null}
            onClick={() => void onRun("domain-on", () => activateOrganizationDomain(organizationId))}
          >
            Activate
          </Button>
          {site.customActive ? (
            <Button type="button" variant="outline" disabled={pending} onClick={() => void onRun("domain-off", () => deactivateOrganizationDomain(organizationId))}>
              Deactivate
            </Button>
          ) : null}
          <Button type="button" variant="outline" disabled={pending} onClick={() => void onRun("domain-remove", () => removeOrganizationDomain(organizationId))}>
            Remove
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function DnsInstructions({ title, records }: { title: string; records: DnsRecord[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="space-y-2">
        {records.map((record) => (
          <li key={`${record.type}:${record.host}`} className="rounded-lg border border-border px-4 py-3 text-sm">
            <p>{record.type}</p>
            <CopyLine label="Host" value={record.host} />
            <CopyLine label="Value" value={record.value} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function CopyLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono">{value}</span>
      <Button
        type="button"
        variant="outline"
        className="h-7"
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => {
            toast.add({ title: `${label} copied`, type: "success" });
          });
        }}
      >
        Copy
      </Button>
    </p>
  );
}
