"use client";

import { useState } from "react";
import { publicEnquiryMessage, websiteEnquiry } from "@/features/leads";
import { submitWebsiteEnquiry } from "@/features/gym-website/api/public-website.fetchers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function WebsiteEnquiryForm({ subdomain: fixedSubdomain }: { subdomain?: string }) {
  const [subdomain, setSubdomain] = useState(fixedSubdomain ?? "");
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = websiteEnquiry({ subdomain: subdomain.trim(), fullName, contact, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await submitWebsiteEnquiry(body);
      setDone(true);
    } catch (caught) {
      setError(publicEnquiryMessage(caught));
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return <p className="text-sm">Your enquiry has been sent.</p>;
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      {fixedSubdomain ? null : (
        <Label className="block space-y-1.5">
          <span>Gym website</span>
          <Input value={subdomain} autoComplete="off" spellCheck={false} onChange={(event) => setSubdomain(event.target.value)} />
        </Label>
      )}
      <Label className="block space-y-1.5">
        <span>Name</span>
        <Input value={fullName} maxLength={80} onChange={(event) => setFullName(event.target.value)} />
      </Label>
      <Label className="block space-y-1.5">
        <span>Contact</span>
        <Input value={contact} maxLength={80} onChange={(event) => setContact(event.target.value)} />
      </Label>
      <Label className="block space-y-1.5">
        <span>Note</span>
        <Input value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} />
      </Label>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending}>Send enquiry</Button>
    </form>
  );
}
