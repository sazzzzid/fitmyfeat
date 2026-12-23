"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { FormField } from "@/components/layout/form-field";
import { logoFileError, logoImageUrl } from "@/lib/gym-identity";
import {
  CONFIG_INVALID,
  configurationPatch,
  draftFromConfiguration,
  type ConfigurationDraft,
} from "@/features/gym-setup/components/gym-configuration-form";
import { GymConfigurationRecords } from "@/features/gym-setup/components/gym-configuration-records";
import { ForbiddenBlock, QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage } from "@/lib/api/client";
import { updateGymConfiguration, uploadConfigurationLogo } from "@/features/gym-setup/api/gym-configuration.fetchers";
import { gymSetupKeys } from "@/features/gym-setup/api/gym-setup.keys";
import type { GymConfiguration } from "@/features/gym-setup/types/gym-configuration";
import { useGymConfiguration } from "@/features/gym-setup/api/gym-setup.hooks";

export function GymConfigurationScreen() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data ? can(PERMISSIONS.GYM_SETTINGS) : false;
  const configuration = useGymConfiguration(allowed);

  if (!user.data) {
    return null;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }

  return (
    <QueryResult
      isLoading={configuration.isLoading}
      isError={configuration.isError}
      error={configuration.error}
      onRetry={() => void configuration.refetch()}
    >
      {configuration.data ? (
        <div className="space-y-8">
          <ProfileDetails configuration={configuration.data} />
          <ConfigurationForm key={JSON.stringify(configuration.data)} configuration={configuration.data} />
          <GymConfigurationRecords configuration={configuration.data} />
        </div>
      ) : null}
    </QueryResult>
  );
}

function shown(value: string | null): string {
  return value && value.trim().length > 0 ? value : "—";
}

function ProfileDetails({ configuration }: { configuration: GymConfiguration }) {
  return (
    <DashboardCard title="Profile">
      <p className="text-sm text-muted-foreground">These details were saved during setup and stay read-only.</p>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Detail label="Gym name" value={shown(configuration.gymName)} />
        <Detail label="Contact" value={shown(configuration.contact)} />
        <Detail label="Contact email" value={shown(configuration.contactEmail)} />
        <Detail label="Address" value={shown(configuration.address)} />
        <Detail label="Map link" value={shown(configuration.mapsUrl)} />
        <Detail label="Timing" value={shown(configuration.timing)} />
        <Detail label="Description" value={shown(configuration.description)} />
      </dl>
    </DashboardCard>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

function ConfigurationForm({ configuration }: { configuration: GymConfiguration }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ConfigurationDraft>(() => draftFromConfiguration(configuration));
  const [facility, setFacility] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const logo = logoImageUrl(configuration.logoValue);

  function update(patch: Partial<ConfigurationDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function addFacility() {
    const label = facility.trim();
    if (label.length === 0 || draft.facilities.includes(label)) {
      setError(CONFIG_INVALID);
      return;
    }
    update({ facilities: [...draft.facilities, label] });
    setFacility("");
    setError(null);
  }

  async function save() {
    const body = configurationPatch(draft, configuration);
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await updateGymConfiguration(body);
      queryClient.setQueryData(gymSetupKeys.gymConfiguration, saved);
      toast.add({ title: "Configuration saved", type: "success" });
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setPending(false);
    }
  }

  async function replaceLogo(picked: File | undefined) {
    if (!picked) {
      return;
    }
    const file = await optimizeImage(picked, "logo");
    const problem = logoFileError(file);
    if (problem) {
      setLogoError(problem);
      return;
    }
    setLogoError(null);
    setPending(true);
    try {
      const saved = await uploadConfigurationLogo(file);
      queryClient.setQueryData(gymSetupKeys.gymConfiguration, saved);
      toast.add({ title: "Logo replaced", type: "success" });
    } catch (uploadError) {
      setLogoError(getErrorMessage(uploadError));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Configuration">
      <div className="flex items-center gap-3">
        {logo ? (
          <span
            role="img"
            aria-label={configuration.gymName ? `${configuration.gymName} logo` : "Gym logo"}
            className="size-14 shrink-0 rounded-xl border border-border bg-card bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${logo}")` }}
          />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
            No logo
          </div>
        )}
        <div className="min-w-0 space-y-1">
          <Label htmlFor="configuration-logo">Replace logo</Label>
          <input
            id="configuration-logo"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            disabled={pending}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void replaceLogo(file);
            }}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-2.5 file:py-1 file:text-sm file:font-medium file:text-foreground"
          />
          <p className="text-xs text-muted-foreground">PNG, JPEG, WEBP, or GIF. Up to 2 MB.</p>
        </div>
      </div>
      {logoError ? <p className="text-sm text-destructive" role="alert">{logoError}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="config-phone" label="Phone" value={draft.phone} onChange={(event) => update({ phone: event.target.value })} />
        <FormField id="config-email" label="Public email" value={draft.publicEmail} onChange={(event) => update({ publicEmail: event.target.value })} />
        <FormField id="config-open" label="Opening time" type="time" value={draft.openingTime} onChange={(event) => update({ openingTime: event.target.value })} />
        <FormField id="config-close" label="Closing time" type="time" value={draft.closingTime} onChange={(event) => update({ closingTime: event.target.value })} />
      </div>
      <ColorField id="config-primary" label="Primary color" value={draft.primaryColor} onChange={(value) => update({ primaryColor: value })} />
      <ColorField id="config-accent" label="Accent color" value={draft.accentColor} onChange={(value) => update({ accentColor: value })} />
      <div className="space-y-2">
        <Label htmlFor="config-policies">Policies</Label>
        <Textarea id="config-policies" value={draft.policies} onChange={(event) => update({ policies: event.target.value })} />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Facilities</p>
        {draft.facilities.length === 0 ? <p className="text-sm text-muted-foreground">None.</p> : null}
        <ul className="space-y-2">
          {draft.facilities.map((label) => (
            <li key={label} className="flex items-center justify-between gap-3 text-sm">
              <span>{label}</span>
              <Button type="button" variant="outline" onClick={() => update({ facilities: draft.facilities.filter((item) => item !== label) })}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <FormField id="config-facility" label="Add a facility" value={facility} onChange={(event) => setFacility(event.target.value)} />
          </div>
          <Button type="button" variant="outline" onClick={addFacility}>Add</Button>
        </div>
      </div>

      <SettingsEditor draft={draft} onChange={(settings) => update({ settings })} />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="button" disabled={pending} onClick={() => void save()}>
        {pending ? "Saving" : "Save configuration"}
      </Button>
    </DashboardCard>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const swatch = /^#[0-9a-f]{6}$/i.test(value) ? value : "transparent";
  return (
    <div className="flex items-end gap-3">
      <span className="mb-1 size-9 shrink-0 rounded-md border border-border" style={{ backgroundColor: swatch }} aria-hidden />
      <div className="min-w-0 flex-1">
        <FormField id={id} label={label} value={value} onChange={(event) => onChange(event.target.value)} />
      </div>
    </div>
  );
}

function SettingsEditor({
  draft,
  onChange,
}: {
  draft: ConfigurationDraft;
  onChange: (settings: ConfigurationDraft["settings"]) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Settings</p>
      <p className="text-sm text-muted-foreground">Saving replaces the whole settings object. Keys use lowercase letters, numbers, and underscores.</p>
      {draft.settings.map((row, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <FormField
            id={`setting-key-${index}`}
            label="Key"
            value={row.key}
            onChange={(event) => onChange(draft.settings.map((item, itemIndex) => itemIndex === index ? { ...item, key: event.target.value } : item))}
          />
          <FormField
            id={`setting-value-${index}`}
            label="Value"
            value={row.value}
            onChange={(event) => onChange(draft.settings.map((item, itemIndex) => itemIndex === index ? { ...item, value: event.target.value } : item))}
          />
          <Button type="button" variant="outline" onClick={() => onChange(draft.settings.filter((_, itemIndex) => itemIndex !== index))}>
            Remove
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => onChange([...draft.settings, { key: "", value: "" }])}>
        Add setting
      </Button>
    </div>
  );
}
