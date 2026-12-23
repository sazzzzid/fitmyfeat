"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { draftFromSettings, isColor, settingsPatch, type SettingsDraft } from "@/features/platform-settings/components/platform-settings-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { updatePlatformSettings } from "@/features/platform-settings/api/platform-settings.fetchers";
import { platformSettingsKeys } from "@/features/platform-settings/api/platform-settings.keys";
import type { PlatformSettings, PlatformSettingsUpdate } from "@/features/platform-settings/types/platform-settings";
import { usePlatformSettings } from "@/features/platform-settings/api/platform-settings.hooks";

export function PlatformSettingsView() {
  const settings = usePlatformSettings();

  return (
    <>
      {settings.isPending ? <LoadingBlock /> : null}
      {settings.isError ? <ErrorBlock message={getErrorMessage(settings.error)} onRetry={() => void settings.refetch()} /> : null}
      {settings.data ? <SettingsForm key={JSON.stringify(settings.data)} settings={settings.data} /> : null}
    </>
  );
}

function SettingsForm({ settings }: { settings: PlatformSettings }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SettingsDraft>(() => draftFromSettings(settings));
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<PlatformSettingsUpdate | null>(null);

  function save(patch: PlatformSettingsUpdate) {
    setPending(true);
    setMessage(null);
    setConfirming(null);
    void updatePlatformSettings(patch)
      .then(async () => {
        toast.add({ title: "Platform settings saved", type: "success" });
        await queryClient.invalidateQueries({ queryKey: platformSettingsKeys.platformSettings });
      })
      .catch((error: unknown) => setMessage(getErrorMessage(error)))
      .finally(() => setPending(false));
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const patch = settingsPatch(draft, settings);
        if ("error" in patch) {
          setMessage(patch.error);
          return;
        }
        if (patch.maintenance === true) {
          setConfirming(patch);
          return;
        }
        save(patch);
      }}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <div className="grid items-start gap-6 lg:grid-cols-2">
      <Section title="General">
        <Text id="platform-name" label="Platform name" value={draft.platformName} onChange={(value) => setDraft({ ...draft, platformName: value })} />
        <Text id="support-email" label="Support email" value={draft.supportEmail} onChange={(value) => setDraft({ ...draft, supportEmail: value })} />
      </Section>
      <Section title="Application">
        <Text id="web-url" label="Web URL" value={draft.webUrl} onChange={(value) => setDraft({ ...draft, webUrl: value })} />
        <Text id="app-url" label="App URL" value={draft.appUrl} onChange={(value) => setDraft({ ...draft, appUrl: value })} />
      </Section>
      <Section title="Environment">
        <ChoiceSelect
          id="environment-label"
          label="Recorded environment"
          value={draft.environmentLabel}
          items={[{ value: "production", label: "Production" }, { value: "staging", label: "Staging" }]}
          onChange={(value) => setDraft({ ...draft, environmentLabel: value === "staging" ? "staging" : "production" })}
        />
        <p className="text-sm text-muted-foreground">This label does not switch the server. The running process is {settings.runtimeEnvironment}.</p>
      </Section>
      <Section title="Authentication">
        <Flag label="Allow registration" checked={draft.allowRegistration} onChange={(checked) => setDraft({ ...draft, allowRegistration: checked })} />
        <p className="text-sm text-muted-foreground">When registration is off, creating an account returns “Registration is closed”.</p>
      </Section>
      <Section title="Session">
        <Text id="session-minutes" label="Session minutes" inputMode="numeric" value={draft.sessionMinutes} onChange={(value) => setDraft({ ...draft, sessionMinutes: value })} />
        <p className="text-sm text-muted-foreground">A signed-in session ends after this many minutes. The access token itself still lasts {settings.accessTokenMinutes} minutes.</p>
      </Section>
      <Section title="OTP">
        <Flag label="OTP enabled" checked={draft.otpEnabled} onChange={(checked) => setDraft({ ...draft, otpEnabled: checked })} />
        <Text id="otp-length" label="OTP length" inputMode="numeric" value={draft.otpLength} onChange={(value) => setDraft({ ...draft, otpLength: value })} />
        <Text id="otp-ttl" label="OTP lifetime (minutes)" inputMode="numeric" value={draft.otpTtlMinutes} onChange={(value) => setDraft({ ...draft, otpTtlMinutes: value })} />
        <p className="text-sm text-muted-foreground">Saving these values does not send a code.</p>
      </Section>
      <Section title="Email">
        <ChoiceSelect
          id="email-provider"
          label="Email provider"
          value={draft.emailProvider}
          items={[{ value: "none", label: "None" }, { value: "resend", label: "Resend" }]}
          onChange={(value) => setDraft({ ...draft, emailProvider: value === "resend" ? "resend" : "none" })}
        />
        <Text id="email-from" label="From address" value={draft.emailFrom} onChange={(value) => setDraft({ ...draft, emailFrom: value })} />
        <Flag label="Email enabled" checked={draft.emailEnabled} onChange={(checked) => setDraft({ ...draft, emailEnabled: checked })} />
        <p className="text-sm">{settings.emailSecretConfigured ? "Email secret is configured" : "Email secret is not configured"}</p>
      </Section>
      <Section title="SMS">
        <ChoiceSelect
          id="sms-provider"
          label="SMS provider"
          value={draft.smsProvider}
          items={[{ value: "none", label: "None" }, { value: "msg91", label: "MSG91" }]}
          onChange={(value) => setDraft({ ...draft, smsProvider: value === "msg91" ? "msg91" : "none" })}
        />
        <Text id="sms-sender" label="Sender ID" value={draft.smsSenderId} onChange={(value) => setDraft({ ...draft, smsSenderId: value })} />
        <Flag label="SMS enabled" checked={draft.smsEnabled} onChange={(checked) => setDraft({ ...draft, smsEnabled: checked })} />
        <p className="text-sm text-muted-foreground">Saving these values does not send a message.</p>
      </Section>
      <Section title="Notifications">
        <Flag label="Notify by email" checked={draft.notifyByEmail} onChange={(checked) => setDraft({ ...draft, notifyByEmail: checked })} />
        <Flag label="Notify by SMS" checked={draft.notifyBySms} onChange={(checked) => setDraft({ ...draft, notifyBySms: checked })} />
      </Section>
      <Section title="Storage">
        <Text id="max-upload" label="Maximum upload (MiB)" inputMode="decimal" value={draft.maxUploadMib} onChange={(value) => setDraft({ ...draft, maxUploadMib: value })} />
        <p className="text-sm text-muted-foreground">This is a stored policy. Files stay on local storage, and the gym logo upload limit is unchanged.</p>
      </Section>
      <Section title="API">
        <Text id="api-version" label="API version" value={draft.apiVersion} onChange={(value) => setDraft({ ...draft, apiVersion: value })} />
      </Section>
      <Section title="Rate limit">
        <Text id="rate-limit" label="Requests per minute" inputMode="numeric" value={draft.rateLimitPerMinute} onChange={(value) => setDraft({ ...draft, rateLimitPerMinute: value })} />
        <p className="text-sm text-muted-foreground">0 means no limit. A positive value returns “Rate limit exceeded” after that many requests per IP in one minute. Health is not counted.</p>
      </Section>
      <Section title="Maintenance">
        <Flag label="Maintenance" checked={draft.maintenance} onChange={(checked) => setDraft({ ...draft, maintenance: checked })} />
        <Text id="maintenance-message" label="Maintenance message" value={draft.maintenanceMessage} onChange={(value) => setDraft({ ...draft, maintenanceMessage: value })} />
        <p className="text-sm text-muted-foreground">While maintenance is on, other signed-in roles see this message. Sign-in and this settings page stay available.</p>
      </Section>
      <Section title="Localization">
        <ChoiceSelect
          id="locale"
          label="Locale"
          value={draft.locale}
          items={[{ value: "en", label: "English" }, { value: "hi", label: "Hindi" }]}
          onChange={(value) => setDraft({ ...draft, locale: value === "hi" ? "hi" : "en" })}
        />
        <Text id="time-zone" label="Time zone" value={draft.timeZone} onChange={(value) => setDraft({ ...draft, timeZone: value })} />
      </Section>
      <Section title="Branding">
        <Text id="brand-name" label="Brand name" value={draft.brandName} onChange={(value) => setDraft({ ...draft, brandName: value })} />
        <div className="flex items-end gap-3">
          <span
            className="size-9 shrink-0 rounded-md border border-border"
            style={{ backgroundColor: isColor(draft.primaryColor) ? draft.primaryColor : "transparent" }}
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <Text id="primary-color" label="Primary color" value={draft.primaryColor} onChange={(value) => setDraft({ ...draft, primaryColor: value })} />
          </div>
        </div>
        <p className="text-sm font-medium">{draft.brandName}</p>
      </Section>
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Saving" : "Save settings"}</Button>
      <AlertDialog open={confirming !== null} onOpenChange={(open) => { if (!open) setConfirming(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Turn maintenance on?</AlertDialogTitle>
            <AlertDialogDescription>
              Other signed-in roles will see “{draft.maintenanceMessage}”. You can still open this page and turn maintenance off. Sign-in stays available.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button type="button" disabled={pending || confirming === null} onClick={() => { if (confirming) save(confirming); }}>
              Turn maintenance on
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Text({
  id,
  label,
  value,
  inputMode,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  inputMode?: "numeric" | "decimal";
  onChange: (value: string) => void;
}) {
  return <FormField id={id} label={label} inputMode={inputMode} value={value} autoComplete="off" onChange={(event) => onChange(event.target.value)} />;
}

function Flag({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Label className="flex h-9 items-center gap-2 text-sm font-normal">
      <Switch checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {label}
    </Label>
  );
}
