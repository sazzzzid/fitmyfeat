"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { brandingPatch, contentPatch, flagPatch, APP_INVALID } from "@/components/owner/member-app-form";
import { LogoTile } from "@/components/owner/gym-logo-tile";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import {
  saveMemberAppAttendance,
  saveMemberAppBranding,
  saveMemberAppContent,
  saveMemberAppDiet,
  saveMemberAppMembership,
  saveMemberAppModules,
  saveMemberAppWorkout,
} from "@/lib/api/member-app";
import { queryKeys } from "@/lib/api/query-keys";
import type { MemberAppSettings } from "@/types/member-app";

export function MemberAppSettingsForm({ settings }: { settings: MemberAppSettings }) {
  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Branding settings={settings} />
        <Content settings={settings} />
      </div>
      <FlagCard
        title="Modules"
        note="These switches do not change the workout library, diet plans, membership payments, or attendance codes."
        current={settings.modules}
        labels={{ workouts: "Workouts", diet: "Diet", membership: "Membership", attendance: "Attendance", announcements: "Announcements", communication: "Communication" }}
        save={saveMemberAppModules}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <FlagCard
          title="Workout"
          current={settings.workout}
          labels={{ showInstructions: "Show instructions", showMedia: "Show media" }}
          save={saveMemberAppWorkout}
        />
        <FlagCard title="Diet" current={settings.diet} labels={{ showPortions: "Show portions" }} save={saveMemberAppDiet} />
        <FlagCard
          title="Membership"
          note="Price stays hidden unless Show price is on. This screen does not show a price."
          current={settings.membership}
          labels={{ showPrice: "Show price", showBenefits: "Show benefits", showExpiry: "Show expiry" }}
          save={saveMemberAppMembership}
        />
        <FlagCard
          title="Attendance"
          note="This records whether a future member app may show the QR code. It does not change the attendance code."
          current={settings.attendance}
          labels={{ qrEnabled: "QR code may be shown" }}
          save={saveMemberAppAttendance}
        />
      </div>
    </div>
  );
}

function Branding({ settings }: { settings: MemberAppSettings }) {
  const refresh = useRefresh();
  const [draft, setDraft] = useState({ appName: settings.appName, primaryColor: settings.primaryColor, accentColor: settings.accentColor });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <DashboardCard title="Branding">
      <div className="flex items-center gap-4">
        <LogoTile name={settings.appName} logoValue={settings.logoValue} />
        <div className="space-y-1 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <span className="size-3 rounded-full border border-border" style={{ backgroundColor: draft.primaryColor }} />
            {draft.primaryColor}
          </p>
          <p className="flex items-center gap-2">
            <span className="size-3 rounded-full border border-border" style={{ backgroundColor: draft.accentColor }} />
            {draft.accentColor}
          </p>
          <p>
            The logo stays on <Link href={ROUTES.ownerConfiguration} className="underline-offset-4 hover:underline">Gym Settings</Link>. Clear a name or color and save to use the gym fallback.
          </p>
        </div>
      </div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = brandingPatch(settings, draft);
        if ("error" in body) {
          setError(body.error);
          return;
        }
        setPending(true);
        setError(null);
        void saveMemberAppBranding(body).then(() => {
          refresh();
          toast.add({ title: "Branding saved", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught))).finally(() => setPending(false));
      }}>
        <Field label="App name" value={draft.appName} maxLength={40} onChange={(appName) => setDraft({ ...draft, appName })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Primary color" value={draft.primaryColor} maxLength={7} onChange={(primaryColor) => setDraft({ ...draft, primaryColor })} />
          <Field label="Accent color" value={draft.accentColor} maxLength={7} onChange={(accentColor) => setDraft({ ...draft, accentColor })} />
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Save branding</Button>
      </form>
    </DashboardCard>
  );
}

function Content({ settings }: { settings: MemberAppSettings }) {
  const refresh = useRefresh();
  const [draft, setDraft] = useState({
    welcomeTitle: settings.content.welcomeTitle ?? "",
    welcomeBody: settings.content.welcomeBody ?? "",
    supportNote: settings.content.supportNote ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <DashboardCard title="Welcome">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = contentPatch(settings.content, draft);
        if ("error" in body) {
          setError(body.error ?? APP_INVALID);
          return;
        }
        setPending(true);
        setError(null);
        void saveMemberAppContent(body).then(() => {
          refresh();
          toast.add({ title: "Welcome saved", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught))).finally(() => setPending(false));
      }}>
        <Field label="Welcome title" value={draft.welcomeTitle} maxLength={80} onChange={(welcomeTitle) => setDraft({ ...draft, welcomeTitle })} />
        <div className="space-y-2">
          <Label htmlFor="member-app-welcome">Welcome</Label>
          <Textarea id="member-app-welcome" value={draft.welcomeBody} maxLength={500} onChange={(event) => setDraft({ ...draft, welcomeBody: event.target.value })} />
        </div>
        <Field label="Support note" value={draft.supportNote} maxLength={200} onChange={(supportNote) => setDraft({ ...draft, supportNote })} />
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Save welcome</Button>
      </form>
    </DashboardCard>
  );
}

function FlagCard<Key extends string>({
  title,
  note,
  current,
  labels,
  save,
}: {
  title: string;
  note?: string;
  current: Record<Key, boolean>;
  labels: Record<Key, string>;
  save: (body: Partial<Record<Key, boolean>>) => Promise<MemberAppSettings>;
}) {
  const refresh = useRefresh();
  const [draft, setDraft] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const keys = Object.keys(current) as Key[];

  return (
    <DashboardCard title={title}>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = flagPatch(current, draft);
        if ("error" in body) {
          setError(body.error);
          return;
        }
        setPending(true);
        setError(null);
        void save(body).then(() => {
          refresh();
          toast.add({ title: `${title} saved`, type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught))).finally(() => setPending(false));
      }}>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {keys.map((key) => (
            <Label key={key} className="flex items-center gap-2 font-normal">
              <Checkbox checked={draft[key]} onCheckedChange={(value) => setDraft({ ...draft, [key]: value === true })} />
              {labels[key]}
            </Label>
          ))}
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Save</Button>
      </form>
    </DashboardCard>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange: (value: string) => void }) {
  const id = `member-app-${label.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function useRefresh(): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: queryKeys.memberApp });
  };
}
