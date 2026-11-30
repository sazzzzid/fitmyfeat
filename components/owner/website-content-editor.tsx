"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { CONTENT_INVALID, contentPatch, facilityLabel, type ContentDraft } from "@/components/owner/website-content-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { saveWebsiteContent } from "@/lib/api/gym-website";
import { getMembershipProducts } from "@/lib/api/membership-products";
import { queryKeys } from "@/lib/api/query-keys";
import { getStaff } from "@/lib/api/staff";
import type { WebsiteContent } from "@/types/gym-website";

export function WebsiteContentEditor({ content }: { content: WebsiteContent }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<ContentDraft>(() => ({
    headline: content.headline ?? "",
    intro: content.intro ?? "",
    about: content.about ?? "",
    phone: content.phone ?? "",
    email: content.email ?? "",
    address: content.address ?? "",
    mapsUrl: content.mapsUrl ?? "",
    seoTitle: content.seoTitle ?? "",
    seoDescription: content.seoDescription ?? "",
    enquiriesEnabled: content.enquiriesEnabled,
    trialsEnabled: content.trialsEnabled,
    showPlans: content.showPlans,
    facilities: content.facilities,
    trainerIds: content.trainerIds,
    productIds: content.productIds,
  }));
  const [facility, setFacility] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = contentPatch(content, draft);
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await saveWebsiteContent(body);
      void client.invalidateQueries({ queryKey: queryKeys.gymWebsite });
      toast.add({ title: "Page saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Page content">
      <p className="text-sm text-muted-foreground">
        These are the words you type. Empty contact fields fall back to the gym profile only on the public page. Logo and colors stay on{" "}
        <Link href={ROUTES.ownerConfiguration} className="underline-offset-4 hover:underline">Gym Settings</Link>.
      </p>
      <form className="space-y-6" onSubmit={(event) => void submit(event)}>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <Field label="Headline" value={draft.headline} maxLength={80} onChange={(headline) => setDraft({ ...draft, headline })} />
            <Field label="Intro" value={draft.intro} maxLength={300} onChange={(intro) => setDraft({ ...draft, intro })} />
            <div className="space-y-2">
              <Label htmlFor="website-about">About</Label>
              <Textarea id="website-about" value={draft.about} maxLength={2000} onChange={(event) => setDraft({ ...draft, about: event.target.value })} />
            </div>
          </div>
          <div className="space-y-3">
            <Field label="Phone" value={draft.phone} maxLength={40} onChange={(phone) => setDraft({ ...draft, phone })} />
            <Field label="Email" value={draft.email} maxLength={80} onChange={(email) => setDraft({ ...draft, email })} />
            <Field label="Address" value={draft.address} maxLength={200} onChange={(address) => setDraft({ ...draft, address })} />
            <Field label="Maps URL" value={draft.mapsUrl} maxLength={200} onChange={(mapsUrl) => setDraft({ ...draft, mapsUrl })} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="SEO title" value={draft.seoTitle} maxLength={70} onChange={(seoTitle) => setDraft({ ...draft, seoTitle })} />
          <Field label="SEO description" value={draft.seoDescription} maxLength={160} onChange={(seoDescription) => setDraft({ ...draft, seoDescription })} />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Flag label="Accept enquiries" checked={draft.enquiriesEnabled} onChange={(enquiriesEnabled) => setDraft({ ...draft, enquiriesEnabled })} />
          <Flag label="Accept trial requests" checked={draft.trialsEnabled} onChange={(trialsEnabled) => setDraft({ ...draft, trialsEnabled })} />
          <Flag label="Show selected plans" checked={draft.showPlans} onChange={(showPlans) => setDraft({ ...draft, showPlans })} />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <div className="space-y-2">
              <Label htmlFor="website-facility">Facility</Label>
              <Input id="website-facility" value={facility} onChange={(event) => setFacility(event.target.value)} />
            </div>
            <Button type="button" variant="outline" onClick={() => {
              const label = facilityLabel(facility);
              if (!label || draft.facilities.includes(label) || draft.facilities.length >= 30) {
                setError(CONTENT_INVALID);
                return;
              }
              setDraft({ ...draft, facilities: [...draft.facilities, label] });
              setFacility("");
            }}>Add facility</Button>
            <ChipList values={draft.facilities} onRemove={(value) => setDraft({ ...draft, facilities: draft.facilities.filter((item) => item !== value) })} />
          </div>
          <IdPicker title="Trainers" values={draft.trainerIds} onChange={(trainerIds) => setDraft({ ...draft, trainerIds })} kind="trainers" />
          <IdPicker title="Plans" values={draft.productIds} onChange={(productIds) => setDraft({ ...draft, productIds })} kind="plans" />
        </div>
        <p className="text-xs text-muted-foreground">Clear a text field and save to remove it. Saving facilities, trainers, or plans replaces that whole list.</p>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Save page</Button>
      </form>
    </DashboardCard>
  );
}

function IdPicker({
  title,
  values,
  kind,
  onChange,
}: {
  title: string;
  values: string[];
  kind: "trainers" | "plans";
  onChange: (values: string[]) => void;
}) {
  const { can } = usePermissions();
  const allowed = kind === "trainers" ? can(PERMISSIONS.MANAGE_STAFF) : can(PERMISSIONS.MANAGE_MEMBERS);
  const staff = useQuery({ queryKey: queryKeys.staff, queryFn: getStaff, enabled: kind === "trainers" && allowed, retry: false });
  const products = useQuery({ queryKey: queryKeys.membershipProducts, queryFn: getMembershipProducts, enabled: kind === "plans" && allowed, retry: false });
  const [manual, setManual] = useState("");
  const choices = kind === "trainers"
    ? (staff.data?.staff.filter((person) => person.title === "trainer" && !person.disabled) ?? []).map((person) => ({ id: person.id, label: person.fullName }))
    : (products.data?.products.filter((product) => product.isActive) ?? []).map((product) => ({ id: product.id, label: product.name }));

  function add(id: string) {
    if (!id || values.includes(id) || values.length >= 30) {
      return;
    }
    onChange([...values, id]);
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{title}</p>
      {allowed ? (
        <select className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" value="" onChange={(event) => add(event.target.value)}>
          <option value="">Add</option>
          {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
        </select>
      ) : (
        <div className="flex gap-2">
          <Input value={manual} placeholder="Id" onChange={(event) => setManual(event.target.value)} />
          <Button type="button" variant="outline" onClick={() => { add(manual.trim()); setManual(""); }}>Add</Button>
        </div>
      )}
      <ChipList
        values={values}
        labelFor={Object.fromEntries(choices.map((choice) => [choice.id, choice.label]))}
        onRemove={(value) => onChange(values.filter((item) => item !== value))}
      />
    </div>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange: (value: string) => void }) {
  const id = `website-${label.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Flag({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <Label className="flex items-center gap-2 font-normal">
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {label}
    </Label>
  );
}

function ChipList({
  values,
  labelFor,
  onRemove,
}: {
  values: string[];
  labelFor?: Record<string, string>;
  onRemove: (value: string) => void;
}) {
  if (values.length === 0) {
    return null;
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <li key={value}>
          <button
            type="button"
            className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            aria-label={`Remove ${labelFor?.[value] ?? value}`}
            onClick={() => onRemove(value)}
          >
            {labelFor?.[value] ?? value} ×
          </button>
        </li>
      ))}
    </ul>
  );
}
