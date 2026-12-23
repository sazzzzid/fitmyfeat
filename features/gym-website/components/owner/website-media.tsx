"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { galleryFileError, testimonialBody } from "@/features/gym-website/components/owner/website-content-form";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage } from "@/lib/api/client";
import { addTestimonial, deleteGalleryImage, deleteTestimonial, getOwnedGalleryImage, uploadGalleryImage } from "@/features/gym-website/api/gym-website.fetchers";
import { gymWebsiteKeys } from "@/features/gym-website/api/gym-website.keys";
import type { WebsiteImage, WebsiteQuote } from "@/features/gym-website/types/gym-website";

export function WebsiteMedia({ gallery, testimonials }: { gallery: WebsiteImage[]; testimonials: WebsiteQuote[] }) {
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [quote, setQuote] = useState("");

  function refresh() {
    void client.invalidateQueries({ queryKey: gymWebsiteKeys.gymWebsite });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Gallery">
        <p className="text-sm text-muted-foreground">Up to 12 images. There is no public file address. Visitors see an image only while the site is published.</p>
        <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
          const picked = event.target.files?.[0];
          if (!picked) return;
          void optimizeImage(picked, "photo").then((file) => {
            const invalid = galleryFileError(file);
            if (invalid) {
              setError(invalid);
              return;
            }
            setError(null);
            return uploadGalleryImage(file).then(() => {
              refresh();
              toast.add({ title: "Image added", type: "success" });
            });
          }).catch((caught: unknown) => setError(getErrorMessage(caught)));
        }} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gallery.map((image) => (
            <li key={image.id} className="space-y-2">
              <OwnedImage id={image.id} />
              <p className="truncate text-xs text-muted-foreground">{image.fileName}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void deleteGalleryImage(image.id).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)))}>Remove</Button>
            </li>
          ))}
        </ul>
      </DashboardCard>
      <DashboardCard title="Testimonials">
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          const body = testimonialBody({ name, quote });
          if ("error" in body) {
            setError(body.error);
            return;
          }
          setError(null);
          void addTestimonial(body).then(() => {
            refresh();
            setName("");
            setQuote("");
            toast.add({ title: "Quote added", type: "success" });
          }).catch((caught: unknown) => setError(getErrorMessage(caught)));
        }}>
          <div className="space-y-2">
            <Label htmlFor="website-quote-name">Name</Label>
            <Input id="website-quote-name" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-quote">Quote</Label>
            <Input id="website-quote" value={quote} maxLength={300} onChange={(event) => setQuote(event.target.value)} />
          </div>
          <Button type="submit">Add quote</Button>
        </form>
        <ul className="text-sm">
          {testimonials.map((item) => (
            <li key={item.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
              <p className="font-medium">{item.name}</p>
              <p className="text-muted-foreground">{item.quote}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void deleteTestimonial(item.id).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)))}>Remove</Button>
            </li>
          ))}
        </ul>
      </DashboardCard>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}

function OwnedImage({ id }: { id: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url = "";
    let cancelled = false;
    void getOwnedGalleryImage(id).then((blob) => {
      url = URL.createObjectURL(blob);
      if (!cancelled) setSrc(url);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return src ? <span aria-hidden="true" className="block aspect-square w-full rounded-lg bg-cover bg-center" style={{ backgroundImage: `url("${src}")` }} /> : <span className="block aspect-square w-full rounded-lg bg-muted" />;
}
