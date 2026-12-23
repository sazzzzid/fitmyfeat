"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { couponCreate, memberId, offerCreate, offerPatch } from "@/features/marketing/components/marketing-form";
import { MemberSelect } from "@/features/marketing/components/marketing-members";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { createCoupon, createOffer, redeemCoupon, updateOffer } from "@/features/marketing/api/marketing.fetchers";
import { marketingKeys } from "@/features/marketing/api/marketing.keys";
import type { MarketingOffer } from "@/features/marketing/types/marketing";
import { useCoupons, useOffers } from "@/features/marketing/api/marketing.hooks";

export function MarketingOffers() {
  const client = useQueryClient();
  const offers = useOffers();
  const [draft, setDraft] = useState({ name: "", description: "", percentOff: "", startsOn: "", endsOn: "", active: true });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Offers">
      <p className="text-sm text-muted-foreground">Discounts are percents.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = offerCreate(draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void createOffer(body).then(() => {
          setDraft({ name: "", description: "", percentOff: "", startsOn: "", endsOn: "", active: true });
          void client.invalidateQueries({ queryKey: marketingKeys.marketingOffers });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Field label="Percent off" value={draft.percentOff} onChange={(percentOff) => setDraft({ ...draft, percentOff })} />
          <Field label="Starts" value={draft.startsOn} onChange={(startsOn) => setDraft({ ...draft, startsOn })} />
          <Field label="Ends" value={draft.endsOn} onChange={(endsOn) => setDraft({ ...draft, endsOn })} />
          <div className="sm:col-span-2"><Field label="Description" value={draft.description} onChange={(description) => setDraft({ ...draft, description })} /></div>
        </div>
        <Label className="flex items-center gap-2 font-normal"><Checkbox checked={draft.active} onCheckedChange={(value) => setDraft({ ...draft, active: value === true })} />Active</Label>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Add offer</Button>
      </form>
      <QueryResult isLoading={offers.isLoading} isError={offers.isError} error={offers.error} onRetry={() => void offers.refetch()}>
        <ul>{offers.data?.offers.map((offer) => <OfferRow key={offer.id} offer={offer} />)}</ul>
      </QueryResult>
    </DashboardCard>
  );
}

function OfferRow({ offer }: { offer: MarketingOffer }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState({ name: offer.name, description: offer.description ?? "", percentOff: String(offer.percentOff), startsOn: offer.startsOn ?? "", endsOn: offer.endsOn ?? "", active: offer.active });
  const [error, setError] = useState<string | null>(null);
  return (
    <li className="space-y-3 border-t border-border py-4 text-sm first:border-t-0 first:pt-0">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        <Field label="Percent off" value={draft.percentOff} onChange={(percentOff) => setDraft({ ...draft, percentOff })} />
        <Field label="Starts" value={draft.startsOn} onChange={(startsOn) => setDraft({ ...draft, startsOn })} />
        <Field label="Ends" value={draft.endsOn} onChange={(endsOn) => setDraft({ ...draft, endsOn })} />
        <div className="sm:col-span-2"><Field label="Description" value={draft.description} onChange={(description) => setDraft({ ...draft, description })} /></div>
      </div>
      <Label className="flex items-center gap-2 font-normal"><Checkbox checked={draft.active} onCheckedChange={(value) => setDraft({ ...draft, active: value === true })} />Active</Label>
      {error ? <p className="text-destructive" role="alert">{error}</p> : null}
      <Button type="button" variant="outline" size="sm" onClick={() => {
        const body = offerPatch(offer, draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void updateOffer(offer.id, body).then(() => void client.invalidateQueries({ queryKey: marketingKeys.marketingOffers })).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>Save</Button>
    </li>
  );
}

export function MarketingCoupons() {
  const client = useQueryClient();
  const coupons = useCoupons();
  const [draft, setDraft] = useState({ code: "", percentOff: "", maxUses: "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Coupons">
      <p className="text-sm text-muted-foreground">Redeeming counts a use. It does not change a membership payment.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = couponCreate(draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void createCoupon(body).then(() => {
          setDraft({ code: "", percentOff: "", maxUses: "" });
          void client.invalidateQueries({ queryKey: marketingKeys.marketingCoupons });
          toast.add({ title: "Coupon saved", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Code" value={draft.code} onChange={(code) => setDraft({ ...draft, code })} />
          <Field label="Percent off" value={draft.percentOff} onChange={(percentOff) => setDraft({ ...draft, percentOff })} />
          <div className="sm:col-span-2"><Field label="Maximum uses" value={draft.maxUses} onChange={(maxUses) => setDraft({ ...draft, maxUses })} /></div>
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Add coupon</Button>
      </form>
      <QueryResult isLoading={coupons.isLoading} isError={coupons.isError} error={coupons.error} onRetry={() => void coupons.refetch()}>
        <ul className="text-sm">
          {coupons.data?.coupons.map((coupon) => <CouponRow key={coupon.id} coupon={coupon} />)}
        </ul>
      </QueryResult>
    </DashboardCard>
  );
}

function CouponRow({ coupon }: { coupon: { id: string; code: string; percentOff: number; maxUses: number | null; used: number; active: boolean } }) {
  const client = useQueryClient();
  const [member, setMember] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <li className="space-y-3 border-t border-border py-4 first:border-t-0 first:pt-0">
      <p>{coupon.code} · {coupon.percentOff}% · used {coupon.used}{coupon.maxUses === null ? "" : ` of ${coupon.maxUses}`} · {coupon.active ? "Active" : "Inactive"}</p>
      <MemberSelect value={member} onChange={setMember} />
      {error ? <p className="text-destructive" role="alert">{error}</p> : null}
      <Button type="button" variant="outline" size="sm" onClick={() => {
        const id = memberId(member);
        if (typeof id !== "string") return setError(id.error);
        setError(null);
        void redeemCoupon(coupon.id, id).then(() => void client.invalidateQueries({ queryKey: marketingKeys.marketingCoupons })).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>Redeem</Button>
    </li>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
