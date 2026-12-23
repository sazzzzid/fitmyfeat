"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { birthdayPatch, flagPatch, referralPatch, renewalPatch } from "@/features/marketing/components/marketing-form";
import { MarketingSelect } from "@/features/marketing/components/marketing-members";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { saveMarketingBirthdays, saveMarketingChannels, saveMarketingReferral, saveMarketingRenewals } from "@/features/marketing/api/marketing.fetchers";
import { marketingKeys } from "@/features/marketing/api/marketing.keys";
import type { MarketingChannel, MarketingSettings } from "@/features/marketing/types/marketing";

const CHANNELS: { value: MarketingChannel; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
];

export function MarketingSettingsForm({ settings }: { settings: MarketingSettings }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Channels settings={settings} />
      <Referral settings={settings} />
      <Renewals settings={settings} />
      <Birthdays settings={settings} />
    </div>
  );
}

function Channels({ settings }: { settings: MarketingSettings }) {
  return (
    <FlagCard
      title="Channels"
      note="Nothing is sent. These switches do not ask for an API key, a sender number, or an email password."
      current={settings.channels}
      labels={{ whatsapp: "WhatsApp", sms: "SMS", email: "Email" }}
      save={saveMarketingChannels}
    />
  );
}

function Referral({ settings }: { settings: MarketingSettings }) {
  const refresh = useRefresh();
  const [enabled, setEnabled] = useState(settings.referral.enabled);
  const [rewardPoints, setRewardPoints] = useState(String(settings.referral.rewardPoints));
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Referral points">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = referralPatch(settings.referral, { enabled, rewardPoints });
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void saveMarketingReferral(body).then(() => { refresh(); toast.add({ title: "Referral program saved", type: "success" }); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <Check label="Enabled" checked={enabled} onChange={setEnabled} />
        <Field label="Reward points" value={rewardPoints} onChange={setRewardPoints} />
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Save</Button>
      </form>
    </DashboardCard>
  );
}

function Renewals({ settings }: { settings: MarketingSettings }) {
  const refresh = useRefresh();
  const [draft, setDraft] = useState({ enabled: settings.renewals.enabled, daysBefore: String(settings.renewals.daysBefore), channel: settings.renewals.channel, body: settings.renewals.body ?? "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Renewal reminder">
      <p className="text-sm text-muted-foreground">Running it records a campaign. It does not send the reminder.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = renewalPatch(settings.renewals, draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void saveMarketingRenewals(body).then(() => { refresh(); toast.add({ title: "Renewals saved", type: "success" }); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <Check label="Enabled" checked={draft.enabled} onChange={(enabled) => setDraft({ ...draft, enabled })} />
        <Field label="Days before" value={draft.daysBefore} onChange={(daysBefore) => setDraft({ ...draft, daysBefore })} />
        <Channel value={draft.channel} onChange={(channel) => setDraft({ ...draft, channel })} />
        <div className="space-y-2">
          <Label>Message</Label>
          <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
        </div>
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Save</Button>
      </form>
    </DashboardCard>
  );
}

function Birthdays({ settings }: { settings: MarketingSettings }) {
  const refresh = useRefresh();
  const [draft, setDraft] = useState({ enabled: settings.birthdays.enabled, channel: settings.birthdays.channel, body: settings.birthdays.body ?? "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Birthday message">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = birthdayPatch(settings.birthdays, draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void saveMarketingBirthdays(body).then(() => { refresh(); toast.add({ title: "Birthdays saved", type: "success" }); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <Check label="Enabled" checked={draft.enabled} onChange={(enabled) => setDraft({ ...draft, enabled })} />
        <Channel value={draft.channel} onChange={(channel) => setDraft({ ...draft, channel })} />
        <div className="space-y-2">
          <Label>Message</Label>
          <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
        </div>
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Save</Button>
      </form>
    </DashboardCard>
  );
}

function FlagCard<Key extends string>({ title, note, current, labels, save }: { title: string; note: string; current: Record<Key, boolean>; labels: Record<Key, string>; save: (body: Partial<Record<Key, boolean>>) => Promise<MarketingSettings> }) {
  const refresh = useRefresh();
  const [draft, setDraft] = useState(current);
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title={title}>
      <p className="text-sm text-muted-foreground">{note}</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = flagPatch(current, draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void save(body).then(() => { refresh(); toast.add({ title: "Channels saved", type: "success" }); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        {(Object.keys(current) as Key[]).map((key) => (
          <Check key={key} label={labels[key]} checked={draft[key]} onChange={(checked) => setDraft({ ...draft, [key]: checked })} />
        ))}
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Save</Button>
      </form>
    </DashboardCard>
  );
}

export function Channel({ value, onChange }: { value: string; onChange: (value: MarketingChannel) => void }) {
  return (
    <div className="space-y-2">
      <Label>Channel</Label>
      <MarketingSelect value={value} onChange={(next) => onChange(next as MarketingChannel)}>
        {CHANNELS.map((channel) => <option key={channel.value} value={channel.value}>{channel.label}</option>)}
      </MarketingSelect>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <Label className="flex items-center gap-2 font-normal"><Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />{label}</Label>;
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Alert({ message }: { message: string }) {
  return <p className="text-sm text-destructive" role="alert">{message}</p>;
}

function useRefresh(): () => void {
  const client = useQueryClient();
  return () => { void client.invalidateQueries({ queryKey: marketingKeys.marketing }); };
}
