"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { WebsiteEnquiryForm } from "@/components/public/website-enquiry-form";
import { WebsiteTrialForm } from "@/components/public/website-trial-form";
import { LogoTile } from "@/components/layout/gym-logo-tile";
import { EXTERNAL_LINK_REL, safeExternalUrl, safeHexColor } from "@/components/public/public-content";
import { WEBSITE_NOT_FOUND } from "@/components/owner/lead-form";
import { getPublicGalleryImage, getPublicWebsite } from "@/lib/api/gym-website";
import { queryKeys } from "@/lib/api/query-keys";
import { formatRupees } from "@/lib/format";
import type { PublicGymPage } from "@/types/gym-website";

export function GymSiteRoute() {
  const params = useParams<{ subdomain: string }>();
  const subdomain = typeof params.subdomain === "string" ? params.subdomain : "";
  if (!subdomain) {
    return null;
  }
  return <GymSite subdomain={subdomain} />;
}

export function GymSite({ subdomain }: { subdomain: string }) {
  const page = useQuery({
    queryKey: queryKeys.publicWebsite(subdomain),
    queryFn: () => getPublicWebsite(subdomain),
   
  });

  useEffect(() => {
    if (page.data?.seo.title) {
      document.title = page.data.seo.title;
    }
  }, [page.data?.seo.title]);

  if (page.isLoading) {
    return <main className="mx-auto max-w-3xl px-4 py-16 text-sm">Loading</main>;
  }
  if (page.isError || !page.data) {
    return <main className="mx-auto max-w-3xl px-4 py-16 text-sm">{WEBSITE_NOT_FOUND}</main>;
  }
  return <PublishedPage subdomain={subdomain} page={page.data} />;
}

function PublishedPage({ subdomain, page }: { subdomain: string; page: PublicGymPage }) {
  const compact = page.templateCode === "compact";
  const name = page.gymName ?? "Gym";
  const primaryColor = safeHexColor(page.primaryColor);
  const accentColor = safeHexColor(page.accentColor);
  return (
    <main
      className={compact ? "mx-auto max-w-xl space-y-6 px-4 py-10" : "mx-auto max-w-3xl space-y-10 px-4 py-16"}
      style={{ ["--gym-primary" as string]: primaryColor, ["--gym-accent" as string]: accentColor }}
    >
      <header className="space-y-3">
        <LogoTile name={name} logoValue={page.logoValue} />
        <p className="text-sm" style={{ color: accentColor }}>{name}</p>
        <h1 className={page.templateCode === "studio" ? "text-5xl font-semibold tracking-tight" : "text-4xl font-semibold tracking-tight"} style={{ color: primaryColor }}>
          {page.headline ?? name}
        </h1>
        {page.intro ? <p className="text-lg">{page.intro}</p> : null}
      </header>
      {page.about ? <section className="space-y-2"><h2 className="text-xl font-semibold">About</h2><p>{page.about}</p></section> : null}
      <Contact contact={page.contact} />
      {page.facilities.length > 0 ? (
        <section>
          <h2 className="text-xl font-semibold">Facilities</h2>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">{page.facilities.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      ) : null}
      {page.gallery.length > 0 ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {page.gallery.map((image) => <PublicImage key={image.id} subdomain={subdomain} id={image.id} />)}
        </section>
      ) : null}
      {page.trainers.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Trainers</h2>
          {page.trainers.map((trainer) => (
            <article key={trainer.id}>
              <p className="font-medium">{trainer.fullName}</p>
              {trainer.bio ? <p className="text-sm text-muted-foreground">{trainer.bio}</p> : null}
            </article>
          ))}
        </section>
      ) : null}
      {page.plans.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Plans</h2>
          {page.plans.map((plan) => (
            <article key={plan.id} className="rounded-xl border border-border px-4 py-3">
              <p className="font-medium">{plan.name}</p>
              <p className="text-sm">{formatRupees(plan.price)} · {plan.planInterval ?? `${plan.durationDays} days`}</p>
              {plan.benefits.length > 0 ? <p className="text-sm text-muted-foreground">{plan.benefits.join(" · ")}</p> : null}
            </article>
          ))}
        </section>
      ) : null}
      {page.testimonials.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Testimonials</h2>
          {page.testimonials.map((item) => (
            <blockquote key={item.id}>
              <p>{item.quote}</p>
              <p className="text-sm text-muted-foreground">{item.name}</p>
            </blockquote>
          ))}
        </section>
      ) : null}
      {page.enquiriesEnabled ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Enquire</h2>
          <WebsiteEnquiryForm subdomain={subdomain} />
        </section>
      ) : null}
      {page.trialsEnabled ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Request a trial</h2>
          <p className="text-sm text-muted-foreground">This asks the gym for a trial. It does not book a class, and nothing is emailed or sent by SMS.</p>
          <WebsiteTrialForm subdomain={subdomain} />
        </section>
      ) : null}
    </main>
  );
}

function Contact({ contact }: { contact: PublicGymPage["contact"] }) {
  const lines = [contact.phone, contact.email, contact.address].filter((line): line is string => Boolean(line));
  const mapsUrl = safeExternalUrl(contact.mapsUrl);
  if (lines.length === 0 && !mapsUrl) {
    return null;
  }
  return (
    <section className="space-y-1 text-sm">
      <h2 className="text-xl font-semibold">Contact</h2>
      {lines.map((line) => <p key={line}>{line}</p>)}
      {mapsUrl ? (
        <a href={mapsUrl} target="_blank" rel={EXTERNAL_LINK_REL} className="underline-offset-4 hover:underline">
          Map
        </a>
      ) : null}
    </section>
  );
}

function PublicImage({ subdomain, id }: { subdomain: string; id: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url = "";
    let cancelled = false;
    void getPublicGalleryImage(subdomain, id).then((blob) => {
      url = URL.createObjectURL(blob);
      if (!cancelled) setSrc(url);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, subdomain]);
  return src ? <span aria-hidden="true" className="block h-32 w-full rounded-lg bg-cover bg-center" style={{ backgroundImage: `url("${src}")` }} /> : null;
}
