"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { birthdayDate, campaignBody, memberId } from "@/features/marketing/components/marketing-form";
import { Channel } from "@/features/marketing/components/marketing-settings";
import { MarketingSelect, MemberSelect } from "@/features/marketing/components/marketing-members";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api/client";
import {
  createLeadCampaign,
  createMemberCampaign,
  runBirthdays,
  runRenewals,
  saveBirthday,
} from "@/features/marketing/api/marketing.fetchers";
import { marketingKeys } from "@/features/marketing/api/marketing.keys";
import { formatDateTime } from "@/lib/format";
import { useCampaigns } from "@/features/marketing/api/marketing.hooks";

const LEAD_AUDIENCES = [
  { value: "all_open", label: "Open leads" },
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "trial", label: "Trial" },
];
const MEMBER_AUDIENCES = [
  { value: "active", label: "Active accounts" },
  { value: "all", label: "Everyone who has not left" },
];

export function MarketingCampaigns() {
  const client = useQueryClient();
  const campaigns = useCampaigns();
  const [runError, setRunError] = useState<string | null>(null);
  function refresh() {
    void client.invalidateQueries({ queryKey: marketingKeys.marketingCampaigns });
  }
  function run(action: () => Promise<unknown>) {
    setRunError(null);
    void action().then(refresh).catch((caught: unknown) => setRunError(getErrorMessage(caught)));
  }
  return (
    <DashboardCard title="Campaigns">
      <p className="text-sm text-muted-foreground">A campaign is recorded, not delivered. sent stays false. The channel must be turned on first.</p>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <CampaignForm title="Leads" audiences={LEAD_AUDIENCES} onCreate={createLeadCampaign} onDone={refresh} />
        <CampaignForm title="Members" audiences={MEMBER_AUDIENCES} onCreate={createMemberCampaign} onDone={refresh} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => run(runRenewals)}>Record renewal reminder</Button>
        <Button type="button" variant="outline" onClick={() => run(runBirthdays)}>Record birthday messages</Button>
      </div>
      {runError ? <p className="text-sm text-destructive" role="alert">{runError}</p> : null}
      <BirthdayForm />
      <QueryResult isLoading={campaigns.isLoading} isError={campaigns.isError} error={campaigns.error} onRetry={() => void campaigns.refetch()}>
        <ul className="text-sm">
          {campaigns.data?.campaigns.map((campaign) => (
            <li key={campaign.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              <p className="font-medium">{campaign.name} · {campaign.kind} · {campaign.channel}</p>
              <p>{campaign.recipientCount} recorded, not delivered</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(campaign.createdAt)} · {campaign.delivery} · {campaign.sent ? "Sent" : "Recorded · Not sent"}</p>
            </li>
          ))}
        </ul>
      </QueryResult>
    </DashboardCard>
  );
}

function CampaignForm({ title, audiences, onCreate, onDone }: { title: string; audiences: { value: string; label: string }[]; onCreate: (body: { name: string; channel: string; body: string; audience: string }) => Promise<unknown>; onDone: () => void }) {
  const [draft, setDraft] = useState({ name: "", channel: "email", body: "", audience: audiences[0]?.value ?? "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      const body = campaignBody(draft, audiences.map((item) => item.value));
      if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
      setError(null);
      void onCreate(body).then(onDone).catch((caught: unknown) => setError(getErrorMessage(caught)));
    }}>
      <p className="text-sm font-medium">{title}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" value={draft.name} maxLength={80} onChange={(name) => setDraft({ ...draft, name })} />
        <Channel value={draft.channel} onChange={(channel) => setDraft({ ...draft, channel })} />
        <div className="space-y-2 sm:col-span-2">
          <Label>Audience</Label>
          <MarketingSelect value={draft.audience} onChange={(audience) => setDraft({ ...draft, audience })}>
            {audiences.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </MarketingSelect>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Message</Label>
          <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
        </div>
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit">Record campaign</Button>
    </form>
  );
}

function BirthdayForm() {
  const [member, setMember] = useState("");
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      const id = memberId(member);
      const date = birthdayDate(month, day);
      if (typeof id !== "string" || "error" in date) return setError("Marketing values are not valid");
      setError(null);
      void saveBirthday(id, date).then(() => { setMonth(""); setDay(""); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
    }}>
      <p className="text-sm font-medium">Birthday</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><MemberSelect value={member} onChange={setMember} /></div>
        <Field label="Month" value={month} onChange={setMonth} />
        <Field label="Day" value={day} onChange={setDay} />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit">Save birthday</Button>
    </form>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength?: number; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
