"use client";

import { useState } from "react";
import { publicEnquiryMessage, websiteTrial } from "@/features/leads";
import { submitWebsiteTrial } from "@/features/gym-website/api/public-website.fetchers";
import { utcToday } from "@/features/attendance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function WebsiteTrialForm({ subdomain }: { subdomain: string }) {
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [trialOn, setTrialOn] = useState(() => utcToday());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = websiteTrial({ subdomain, fullName, contact, trialOn, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await submitWebsiteTrial(body);
      setDone(true);
    } catch (caught) {
      setError(publicEnquiryMessage(caught));
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return <p className="text-sm">Your trial request has been sent. Nothing else will be emailed or messaged.</p>;
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Label className="block space-y-1.5"><span>Name</span><Input value={fullName} maxLength={80} onChange={(event) => setFullName(event.target.value)} /></Label>
      <Label className="block space-y-1.5"><span>Contact</span><Input value={contact} maxLength={80} onChange={(event) => setContact(event.target.value)} /></Label>
      <Label className="block space-y-1.5"><span>Day</span><Input type="date" value={trialOn} onChange={(event) => setTrialOn(event.target.value)} /></Label>
      <Label className="block space-y-1.5"><span>Note</span><Input value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} /></Label>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending}>Request a trial</Button>
    </form>
  );
}
