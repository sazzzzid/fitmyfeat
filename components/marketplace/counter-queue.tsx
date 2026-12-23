"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { marketplacePickupPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getPickups, searchPickups } from "@/lib/api/marketplace-pickups";
import { queryKeys } from "@/lib/api/query-keys";
import { formatPaise } from "@/lib/format";
import { emptyPickupCopy, PICKUP_VIEWS, pickupViewFromQuery, searchParams } from "@/lib/marketplace/counter";
import { reservationStatusLabel } from "@/features/marketplace/reservations";
import type { PickupSummary, PickupView } from "@/types/marketplace-pickup";

export function CounterQueue() {
  const params = useSearchParams();
  const requested = params.get("view");
  const [view, setView] = useState<PickupView>(() => pickupViewFromQuery(requested));
  const [seenView, setSeenView] = useState(requested);
  if (requested !== seenView) {
    setSeenView(requested);
    if (requested === "awaiting" || requested === "confirmed" || requested === "completed") {
      setView(requested);
    }
  }
  const [finding, setFinding] = useState(false);
  const list = useQuery({
    queryKey: queryKeys.pickups(view),
    queryFn: () => getPickups(view),
  });
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pickup list">
        {PICKUP_VIEWS.map((item) => (
          <Button
            key={item.value}
            type="button"
            variant={view === item.value ? "default" : "outline"}
            aria-pressed={view === item.value}
            onClick={() => setView(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.pickups.length === 0 ? <EmptyBlock title={emptyPickupCopy(view)} /> : null}
      {list.data && list.data.pickups.length > 0 ? (
        <ul className="space-y-3">
          {list.data.pickups.map((item) => (
            <li key={item.reservationId}>
              <PickupRow item={item} />
            </li>
          ))}
        </ul>
      ) : null}
      <Button type="button" variant="outline" onClick={() => setFinding(true)}>Find a reservation</Button>
      <Dialog open={finding} onOpenChange={setFinding}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Find a reservation</DialogTitle>
          </DialogHeader>
          {finding ? <PickupSearch /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PickupSearch() {
  const [number, setNumber] = useState("");
  const [member, setMember] = useState("");
  const [submitted, setSubmitted] = useState<{ reservationNumber: string; member: string } | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const search = useQuery({
    queryKey: queryKeys.pickupSearch(submitted?.reservationNumber ?? "", submitted?.member ?? ""),
    queryFn: () => {
      const params = searchParams(submitted?.reservationNumber ?? "", submitted?.member ?? "");
      if ("error" in params) {
        return Promise.reject(new Error(params.error));
      }
      return searchPickups(params);
    },
    enabled: submitted !== null,
  });

  return (
    <div className="space-y-4">
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const next = searchParams(number, member);
          if ("error" in next) {
            setSearchError(next.error);
            setSubmitted(null);
            return;
          }
          setSearchError(null);
          setSubmitted({ reservationNumber: number.trim(), member: member.trim() });
        }}
      >
        <p className="text-sm text-muted-foreground">Search this gym by reservation number, or by member name or contact. Both fields must match when both are filled.</p>
        {searchError ? <p className="text-sm text-destructive" role="alert">{searchError}</p> : null}
        <FormField id="pickup-number" label="Reservation number" value={number} onChange={(event) => setNumber(event.target.value)} autoComplete="off" />
        <FormField id="pickup-member" label="Member name or contact" value={member} onChange={(event) => setMember(event.target.value)} autoComplete="off" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {search.isPending && submitted ? <LoadingBlock /> : null}
      {search.isError ? <ErrorBlock message={getErrorMessage(search.error)} onRetry={() => void search.refetch()} /> : null}
      {search.data && search.data.matches.length === 0 ? <EmptyBlock title="No reservations matched." /> : null}
      {search.data && search.data.matches.length > 0 ? (
        <ul className="space-y-3">
          {search.data.matches.map((item) => (
            <li key={item.reservationId}>
              <PickupRow item={item} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PickupRow({ item }: { item: PickupSummary }) {
  return (
    <article className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{item.reservationNumber || item.reservationId}</h2>
        <p className="text-sm">{reservationStatusLabel(item.status)}</p>
      </div>
      <p className="text-sm">{item.memberName ?? "Member"} · {item.productName ?? "Product"}</p>
      <p className="text-sm">Balance due {formatPaise(item.balanceDuePaise)}</p>
      {item.readyForHandover ? <p className="text-sm">Balance recorded. Ready to hand over.</p> : null}
      <Link href={marketplacePickupPath(item.reservationId)} className="text-sm text-primary-strong underline-offset-4 hover:underline">
        Open
      </Link>
    </article>
  );
}
