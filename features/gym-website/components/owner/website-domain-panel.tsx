"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { customDomainValue, sslLabel } from "@/features/platform-website";
import { GymSiteLink } from "@/features/gym-website/components/owner/gym-site-link";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import {
  activateMyDomain,
  chooseWebsiteTemplate,
  deactivateMyDomain,
  mapMyDomain,
  publishWebsite,
  removeMyDomain,
  unpublishWebsite,
  verifyMyDomain,
} from "@/features/gym-website/api/gym-website.fetchers";
import { gymWebsiteKeys } from "@/features/gym-website/api/gym-website.keys";
import type { GymWebsite, WebsiteTemplate } from "@/types/gym-website-host";

export function WebsiteDomainPanel({ domain, templates }: { domain: GymWebsite; templates: WebsiteTemplate[] }) {
  const refresh = useRefreshWebsite();
  const [templateCode, setTemplateCode] = useState(domain.templateCode ?? "");
  const [customDomain, setCustomDomain] = useState(domain.customDomain ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<unknown>, title: string) {
    setPending(true);
    setError(null);
    try {
      await action();
      refresh();
      toast.add({ title, type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Domain and publishing">
      <p className="text-sm text-muted-foreground">
        Publishing does not turn the subdomain on. A platform admin sets that. These DNS values are instructions. This screen does not write them or issue a certificate.
      </p>
      <GymSiteLink website={domain} />
      <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Subdomain</dt>
          <dd className="mt-1 font-medium">{domain.subdomain ?? "Not set"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="mt-1 font-medium">{domain.subdomainActive ? "Active" : "Inactive"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">SSL</dt>
          <dd className="mt-1 font-medium">{sslLabel(domain.ssl.subdomain)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Hostname</dt>
          <dd className="mt-1 font-medium">{domain.hostname ?? "Not set"}</dd>
        </div>
      </dl>
      {domain.dns.subdomain ? <DnsLines records={[domain.dns.subdomain]} /> : null}
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-2">
          <Label htmlFor="website-template">Template</Label>
          <select id="website-template" className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm" value={templateCode} onChange={(event) => setTemplateCode(event.target.value)}>
            <option value="">Choose</option>
            {templates.map((template) => <option key={template.code} value={template.code}>{template.name}</option>)}
          </select>
        </div>
        <Button type="button" variant="outline" disabled={pending || templateCode.length === 0} onClick={() => void run(() => chooseWebsiteTemplate(templateCode), "Template saved")}>Use template</Button>
        <Button type="button" disabled={pending || domain.published} onClick={() => void run(publishWebsite, "Site published")}>Publish</Button>
        <Button type="button" variant="outline" disabled={pending || !domain.published} onClick={() => void run(unpublishWebsite, "Site unpublished")}>Unpublish</Button>
      </div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const domainName = customDomainValue(customDomain, domain.apexDomain);
        if (typeof domainName !== "string") {
          setError(domainName.error);
          return;
        }
        void run(() => mapMyDomain(domainName), "Domain saved");
      }}>
        <div className="space-y-2">
          <Label htmlFor="website-custom-domain">Custom domain</Label>
          <Input id="website-custom-domain" value={customDomain} onChange={(event) => setCustomDomain(event.target.value)} />
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Ownership</dt>
            <dd className="mt-1 font-medium">{domain.customVerifiedAt ? "Verified" : "Not verified"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="mt-1 font-medium">{domain.customActive ? "Active" : "Inactive"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">SSL</dt>
            <dd className="mt-1 font-medium">{sslLabel(domain.ssl.custom)}</dd>
          </div>
        </dl>
        {domain.dns.custom ? <DnsLines records={[domain.dns.custom.cname, domain.dns.custom.txt]} /> : null}
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>Save domain</Button>
          <Button type="button" variant="outline" disabled={pending || !domain.customDomain} onClick={() => void run(verifyMyDomain, "Verification checked")}>Verify</Button>
          <Button type="button" variant="outline" disabled={pending || !domain.customVerifiedAt} onClick={() => void run(activateMyDomain, "Domain activated")}>Activate</Button>
          <Button type="button" variant="outline" disabled={pending || !domain.customActive} onClick={() => void run(deactivateMyDomain, "Domain deactivated")}>Deactivate</Button>
          <Button type="button" variant="outline" disabled={pending || !domain.customDomain} onClick={() => void run(removeMyDomain, "Domain removed")}>Remove</Button>
        </div>
      </form>
    </DashboardCard>
  );
}

function DnsLines({ records }: { records: { type: string; host: string; value: string }[] }) {
  return (
    <ul className="space-y-2 text-sm">
      {records.map((record) => (
        <li key={`${record.type}:${record.host}`} className="rounded-lg border border-border px-3 py-2">
          <p className="font-medium">{record.type}</p>
          <p>Host {record.host}</p>
          <p className="break-all">Value {record.value}</p>
        </li>
      ))}
    </ul>
  );
}

function useRefreshWebsite(): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: gymWebsiteKeys.gymWebsite });
  };
}
