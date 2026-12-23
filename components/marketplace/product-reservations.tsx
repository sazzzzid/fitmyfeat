"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PaymentInstructions, SellerQrImage } from "@/components/marketplace/payment-instructions";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES, marketplacePaymentPath, marketplacePickupPath } from "@/constants/routes";
import { usePermissions } from "@/lib/session/use-permissions";
import { formatPaise } from "@/lib/format";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getGymConfiguration } from "@/lib/api/gym-configuration";
import { getInventory } from "@/lib/api/marketplace-inventory";
import {
  cancelGymMarketplaceReservation,
  getGymMarketplace,
  getGymMarketplaceProducts,
  getGymMarketplaceReservations,
} from "@/lib/api/marketplace";
import {
  createMemberReservation,
  getGymReservation,
  markReservationReady,
  quoteReservation,
  type ReservationQuote,
} from "@/lib/api/marketplace-reservations";
import { getSellerProfile } from "@/lib/api/marketplace-seller";
import { collectMemberPages } from "@/lib/api/members";
import { branchFreeUnits, branchReservationProblem, stockedPerBranch } from "@/lib/marketplace/inventory";
import { queryKeys } from "@/lib/api/query-keys";
import { paymentLinkLabel } from "@/lib/marketplace/manual-upi";
import { counterLinkLabel } from "@/lib/marketplace/counter";
import {
  RESERVATION_TERMS,
  matchingVariant,
  reservationDecisions,
  reservationKey,
  reservationStatusLabel,
  reservingMembers,
} from "@/lib/marketplace/reservation-flow";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import { foodListingIssue, foodListingMessage } from "@/lib/marketplace/compliance";
import type { MarketplaceProduct, MarketplaceReservation } from "@/types/marketplace";
import type { InventoryProduct } from "@/types/marketplace-inventory";

export function ProductReservations() {
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: queryKeys.gymMarketplace, queryFn: getGymMarketplace });
  const products = useQuery({ queryKey: queryKeys.gymMarketplaceProducts, queryFn: getGymMarketplaceProducts });
  const inventory = useQuery({ queryKey: queryKeys.inventory, queryFn: getInventory });
  const members = useQuery({
    queryKey: queryKeys.reservationMembers,
    queryFn: () => collectMemberPages(),
  });
  const reservations = useQuery({ queryKey: queryKeys.gymMarketplaceReservations, queryFn: getGymMarketplaceReservations });
  const seller = useQuery({
    queryKey: queryKeys.sellerProfile,
    queryFn: getSellerProfile,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404) && !isStatus(error, 409),
  });
  const configuration = useQuery({
    queryKey: queryKeys.gymConfiguration,
    queryFn: getGymConfiguration,
    enabled: can(PERMISSIONS.MANAGE_GYM_SETUP),
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 403),
  });
  const [detail, setDetail] = useState<MarketplaceReservation | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymMarketplaceReservations });
    await queryClient.invalidateQueries({ queryKey: queryKeys.inventory });
  }

  if (status.isPending || products.isPending || members.isPending) {
    return <LoadingBlock />;
  }
  if (status.isError && isStatus(status.error, 404)) {
    return <EmptyBlock title={API_MESSAGES.gymNotFound} />;
  }
  if (status.isError) {
    return <ErrorBlock message={getErrorMessage(status.error)} onRetry={() => void status.refetch()} />;
  }
  if (products.isError) {
    return <ErrorBlock message={getErrorMessage(products.error)} onRetry={() => void products.refetch()} />;
  }
  if (members.isError) {
    return <ErrorBlock message={getErrorMessage(members.error)} onRetry={() => void members.refetch()} />;
  }
  if (!status.data || !products.data || !members.data) {
    return null;
  }

  const activityAllowed = status.data.activityAllowed;
  const profileReady = seller.data?.status === "active" && seller.data.qrUploaded;
  const branches = configuration.data?.branches ?? [];
  const sellerLicense = seller.data?.fssaiLicense ?? null;
  const now = new Date();
  const published = products.data.products.filter((product) => product.status === "published" && product.availability);
  const reservable = published.filter((product) => foodListingIssue(product, sellerLicense, now) === null);
  const blockedFood = published.flatMap((product) => {
    const issue = foodListingIssue(product, sellerLicense, now);
    return issue ? [{ id: product.id, name: product.name, message: foodListingMessage(issue) }] : [];
  });

  return (
    <div className="space-y-8">
      {!activityAllowed ? <p className="text-sm">Marketplace activity is not allowed. Open reservations can still be reviewed.</p> : null}
      {seller.isSuccess && seller.data.status !== "active" ? (
        <p className="text-sm">
          Payment profile is not active.{" "}
          <Link href={ROUTES.ownerMarketplaceSeller} className="text-primary-strong underline-offset-4 hover:underline">Seller profile</Link>
        </p>
      ) : null}
      {seller.isSuccess && seller.data.status === "active" && !seller.data.qrUploaded ? (
        <p className="text-sm">
          A UPI QR code must be stored before a new reservation.{" "}
          <Link href={ROUTES.ownerMarketplaceSeller} className="text-primary-strong underline-offset-4 hover:underline">Seller profile</Link>
        </p>
      ) : null}
      <p className="text-sm">
        <Link href={ROUTES.ownerMarketplacePayments} className="text-primary-strong underline-offset-4 hover:underline">Payment reviews</Link>
        {" · "}
        <Link href={ROUTES.ownerMarketplacePickups} className="text-primary-strong underline-offset-4 hover:underline">Counter</Link>
      </p>
      {configuration.isPending ? <LoadingBlock /> : null}
      {configuration.isError ? <ErrorBlock message={getErrorMessage(configuration.error)} onRetry={() => void configuration.refetch()} /> : null}
      {configuration.isSuccess && branches.length === 0 ? (
        <p className="text-sm">This gym has no pickup branch, so a reservation cannot be created.</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {activityAllowed && profileReady ? (
          <NewReservation
            members={reservingMembers(members.data.members)}
            products={reservable}
            blocked={blockedFood}
            stockFor={(productId) => inventory.data?.products.find((product) => product.id === productId)}
            branches={branches}
            onCreated={refresh}
            onStale={refresh}
          />
        ) : null}
        <OpenReservation onOpen={async (id) => setDetail(await getGymReservation(id))} />
      </div>
      <ReservationDetails
        reservation={detail ? reservations.data?.reservations.find((item) => item.id === detail.id) ?? detail : null}
        onOpenChange={(open) => { if (!open) setDetail(null); }}
      />
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Open reservations</h2>
        {reservations.isError ? <ErrorBlock message={getErrorMessage(reservations.error)} onRetry={() => void reservations.refetch()} /> : null}
        {reservations.data && reservations.data.reservations.length === 0 ? <EmptyBlock title="No open reservations." /> : null}
        <div className="space-y-4">
          {reservations.data?.reservations.map((reservation) => (
            <ReservationCard key={`${reservation.id}:${reservation.status}`} reservation={reservation} onChanged={refresh} onDetails={setDetail} />
          ))}
        </div>
      </section>
    </div>
  );
}

function NewReservation({
  members,
  products,
  blocked,
  stockFor,
  branches,
  onCreated,
  onStale,
}: {
  members: { id: string; fullName: string }[];
  products: MarketplaceProduct[];
  blocked: { id: string; name: string; message: string }[];
  stockFor: (productId: string) => InventoryProduct | undefined;
  branches: { id: string; name: string; address: string }[];
  onCreated: () => Promise<void>;
  onStale: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>New reservation</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New reservation</DialogTitle>
          </DialogHeader>
          {open ? (
            <ReservationQuoteForm
              members={members}
              products={products}
              blocked={blocked}
              stockFor={stockFor}
              branches={branches}
              onCreated={async () => {
                setOpen(false);
                await onCreated();
              }}
              onStale={onStale}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReservationQuoteForm({
  members,
  products,
  blocked,
  stockFor,
  branches,
  onCreated,
  onStale,
}: {
  members: { id: string; fullName: string }[];
  products: MarketplaceProduct[];
  blocked: { id: string; name: string; message: string }[];
  stockFor: (productId: string) => InventoryProduct | undefined;
  branches: { id: string; name: string; address: string }[];
  onCreated: () => Promise<void>;
  onStale: () => Promise<void>;
}) {
  const [memberId, setMemberId] = useState("");
  const [productId, setProductId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [variantKey, setVariantKey] = useState("");
  const [terms, setTerms] = useState(false);
  const [quote, setQuote] = useState<ReservationQuote | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const product = products.find((item) => item.id === productId) ?? null;
  const stock = product ? stockFor(product.id) : undefined;
  const available = stock?.available;
  const perBranch = stockedPerBranch(stock);
  const branchRow = perBranch ? stock?.branches.find((row) => row.branchId === branchId) ?? null : null;
  const requested = Number(quantity);
  const branchProblem = branchReservationProblem(stock, branchId, Number.isInteger(requested) && requested > 0 ? requested : 1);
  const branch = branches.find((item) => item.id === branchId);

  function clearQuote() {
    setQuote(null);
    setKey(null);
    setTerms(false);
  }

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const count = Number(quantity);
        const variant = product ? matchingVariant(product.variants, variantKey) : null;
        if (variant !== null && "error" in variant) {
          setMessage(variant.error);
          return;
        }
        if (!quote || !key || !product) {
          setMessage("Get a quote before creating the reservation.");
          return;
        }
        if (!terms) {
          setMessage("Confirm the terms before creating the reservation.");
          return;
        }
        if (branchId.length === 0) {
          setMessage("Choose a pickup branch.");
          return;
        }
        if (branchProblem) {
          setMessage(branchProblem);
          return;
        }
        setPending(true);
        setMessage(null);
        void createMemberReservation({
          memberId,
          productId,
          branchId,
          quantity: count,
          paymentMethod: "upi",
          confirmTerms: true,
          idempotencyKey: key,
          ...(variant ? { variant } : {}),
        })
          .then(async () => {
            clearQuote();
            toast.add({ title: "Reservation created", type: "success" });
            await onCreated();
          })
          .catch(async (error: unknown) => {
            setMessage(getErrorMessage(error));
            if (isStatus(error, 409)) {
              await onStale();
            }
          })
          .finally(() => setPending(false));
      }}
    >
      {blocked.map((item) => (
        <p key={item.id} className="text-sm">{item.name}: {item.message}. It is not offered for a reservation.</p>
      ))}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <ChoiceSelect id="reserve-member" label="Member" value={memberId} items={members.map((member) => ({ value: member.id, label: member.fullName }))} placeholder="Choose a member" onChange={(value) => { setMemberId(value); clearQuote(); }} />
      <ChoiceSelect id="reserve-product" label="Product" value={productId} items={products.map((item) => ({ value: item.id, label: item.name }))} placeholder="Choose a product" onChange={(value) => { setProductId(value); setVariantKey(""); clearQuote(); }} />
      {product && !perBranch ? <p className="text-sm text-muted-foreground">Available to reserve: {available ?? "not loaded"}.</p> : null}
      {product && perBranch ? <p className="text-sm text-muted-foreground">Stock for this product is set per branch. Choose a branch to see its free units.</p> : null}
      {product && product.variants.length > 0 ? (
        <ChoiceSelect
          id="reserve-variant"
          label="Variant"
          value={variantKey}
          items={product.variants.map((variant) => ({ value: `${variant.name}:${variant.value}`, label: `${variant.name}: ${variant.value}` }))}
          placeholder="Choose a variant"
          onChange={(value) => { setVariantKey(value); clearQuote(); }}
        />
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="reserve-quantity">Quantity</Label>
        <input id="reserve-quantity" inputMode="numeric" value={quantity} onChange={(event) => { setQuantity(event.target.value); clearQuote(); }} className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" />
      </div>
      <ChoiceSelect
        id="reserve-branch"
        label="Pickup branch"
        value={branchId}
        items={branches.map((item) => ({ value: item.id, label: branchChoiceLabel(item.name, perBranch ? stock?.branches.find((row) => row.branchId === item.id) : undefined, perBranch) }))}
        placeholder="Choose a branch"
        onChange={(value) => { setBranchId(value); clearQuote(); }}
      />
      {branchRow ? <p className="text-sm text-muted-foreground">Free at this branch: {branchFreeUnits(branchRow)} ({branchRow.stockOnHand} on hand, {branchRow.reservedQuantity} reserved).</p> : null}
      {branchProblem ? <p className="text-sm text-warning" role="status">{branchProblem}</p> : null}
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() => {
          const count = Number(quantity);
          const variant = product ? matchingVariant(product.variants, variantKey) : { error: "Choose a product." };
          if (variant !== null && "error" in variant) {
            setMessage(variant.error);
            return;
          }
          if (!product || memberId.length === 0 || !Number.isInteger(count) || count < 1 || count > 100) {
            setMessage("Choose a member, product, and a quantity from 1 to 100.");
            return;
          }
          setPending(true);
          setMessage(null);
          void quoteReservation({ memberId, productId, quantity: count, ...(variant ? { variant } : {}) })
            .then((next) => {
              setQuote(next);
              setKey(reservationKey());
            })
            .catch((error: unknown) => {
              const text = getErrorMessage(error);
              setMessage(text === "Payment profile is not active" ? `${text}. Open the seller profile.` : text);
            })
            .finally(() => setPending(false));
        }}
      >
        Get quote
      </Button>
      {quote ? (
        <div className="space-y-2 rounded-xl border border-border p-4 text-sm">
          <p>{quote.productName} × {quote.quantity}</p>
          <p>Unit price {formatPaise(quote.unitPricePaise)}</p>
          <p>Total {formatPaise(quote.totalPaise)}</p>
          <p>Advance {quote.advancePercent}% · due now {formatPaise(quote.advancePaise)}</p>
          <p>Remaining at pickup {formatPaise(quote.remainingPaise)}</p>
          <PaymentInstructions
              advancePaise={quote.advancePaise}
              upiId={quote.paymentInstructions.upiId}
              beneficiaryName={quote.paymentInstructions.beneficiaryName}
              paymentInstruction={quote.paymentInstructions.paymentInstruction}
              purpose={quote.paymentProofPurpose}
              qr={quote.paymentInstructions.qrAvailable ? <SellerQrImage /> : <p className="text-sm text-muted-foreground">No QR code is available.</p>}
            />
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Business name</dt>
              <dd>{quote.seller.businessName || "Not stored"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Return policy</dt>
              <dd>{quote.seller.returnPolicy || "Not stored"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Grievance contact</dt>
              <dd>{quote.seller.grievanceContact || "Not stored"}</dd>
            </div>
          </dl>
          <p className="text-sm text-muted-foreground">These instructions are copied onto the reservation when it is created. Later changes to the seller profile do not change this reservation.</p>
          {branch ? <p>Pickup: {branch.name}, {branch.address}</p> : null}
          <p>Payment deadline is 30 minutes after the reservation is created.</p>
          <Label className="items-start font-normal">
            <Checkbox checked={terms} onCheckedChange={(checked) => setTerms(checked === true)} />
            <span>{RESERVATION_TERMS}</span>
          </Label>
          <Button type="submit" disabled={pending || !terms || branchId.length === 0 || branchProblem !== null}>{pending ? "Saving" : "Create reservation"}</Button>
        </div>
      ) : null}
    </form>
  );
}

function branchChoiceLabel(
  name: string,
  row: { stockOnHand: number; reservedQuantity: number; availability: boolean } | undefined,
  perBranch: boolean,
): string {
  if (!perBranch) {
    return name;
  }
  if (!row) {
    return `${name} · no stock`;
  }
  if (!row.availability) {
    return `${name} · turned off`;
  }
  return `${name} · ${branchFreeUnits(row)} free`;
}

function OpenReservation({ onOpen }: { onOpen: (id: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>Open reservation</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open reservation</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              setMessage(null);
              void onOpen(id.trim())
                .then(() => setOpen(false))
                .catch((error: unknown) => setMessage(getErrorMessage(error)));
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="open-reservation">Reservation id</Label>
              <input id="open-reservation" value={id} onChange={(event) => setId(event.target.value)} className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" />
            </div>
            {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
            <Button type="submit">Open</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReservationDetails({
  reservation,
  onOpenChange,
}: {
  reservation: MarketplaceReservation | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={reservation !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{reservation ? reservation.reservationNumber ?? reservation.id : "Reservation"}</DialogTitle>
        </DialogHeader>
        {reservation ? (
          <div className="space-y-3 text-sm">
            {reservation.upiId ? <p>{reservation.beneficiaryName} · {reservation.upiId}</p> : null}
            {reservation.paymentInstruction ? <p>{reservation.paymentInstruction}</p> : null}
            <dl className="space-y-2">
              <div>
                <dt className="text-muted-foreground">Business name on this reservation</dt>
                <dd>{reservation.businessName || "Not stored"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Return policy on this reservation</dt>
                <dd>{reservation.returnPolicy || "Not stored"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Grievance contact on this reservation</dt>
                <dd>{reservation.grievanceContact || "Not stored"}</dd>
              </div>
            </dl>
            <p className="text-muted-foreground">Taken from this reservation. A later seller profile edit does not change them.</p>
            {reservation.escalated ? <p>The payment deadline passed before this was verified.</p> : null}
            {reservation.imageStoredNames && reservation.imageStoredNames.length > 0 ? (
              <p className="text-xs text-muted-foreground">{reservation.imageStoredNames.join(", ")}</p>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ReservationCard({
  reservation,
  onChanged,
  onDetails,
}: {
  reservation: MarketplaceReservation;
  onChanged: () => Promise<void>;
  onDetails: (reservation: MarketplaceReservation) => void;
}) {
  const decisions = reservationDecisions(reservation.status);
  const paymentLink = reservation.paymentMethod === "upi" ? paymentLinkLabel(reservation.status) : null;
  const counterLink = counterLinkLabel(reservation.status);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<MarketplaceReservation>) {
    setPending(true);
    setMessage(null);
    try {
      await action();
      toast.add({ title: "Reservation updated", type: "success" });
      await onChanged();
    } catch (error) {
      setMessage(getErrorMessage(error));
      if (isStatus(error, 409)) {
        // The refreshed row remounts when its status changed, so the message also goes in a toast.
        toast.add({ title: getErrorMessage(error), type: "error" });
        await onChanged();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold">{reservation.reservationNumber ?? reservation.id}</h3>
        <p className="text-sm">{reservationStatusLabel(reservation.status)}</p>
      </div>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <p className="text-sm">
        {reservation.productName}
        {reservation.variantName ? ` · ${reservation.variantName}: ${reservation.variantValue}` : ""}
        {typeof reservation.quantity === "number" ? ` · Quantity ${reservation.quantity}` : ""}
      </p>
      {typeof reservation.advancePaise === "number" || typeof reservation.remainingPaise === "number" ? (
        <p className="text-sm">
          {typeof reservation.advancePaise === "number" ? `Due now ${formatPaise(reservation.advancePaise)}` : ""}
          {typeof reservation.advancePaise === "number" && typeof reservation.remainingPaise === "number" ? " · " : ""}
          {typeof reservation.remainingPaise === "number" ? `Due at pickup ${formatPaise(reservation.remainingPaise)}` : ""}
        </p>
      ) : null}
      {reservation.paymentDeadline ? <PaymentDeadline deadline={reservation.paymentDeadline} /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {decisions.includes("ready") ? (
          <Button type="button" size="sm" disabled={pending} onClick={() => void run(() => markReservationReady(reservation.id))}>Mark ready</Button>
        ) : null}
        {paymentLink ? (
          <Link href={marketplacePaymentPath(reservation.id)} className="text-sm text-primary-strong underline-offset-4 hover:underline">
            {paymentLink}
          </Link>
        ) : null}
        {counterLink ? (
          <Link href={marketplacePickupPath(reservation.id)} className="text-sm text-primary-strong underline-offset-4 hover:underline">
            {counterLink}
          </Link>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" />}>
            Actions
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onDetails(reservation)}>Details</DropdownMenuItem>
            {decisions.includes("cancel") ? (
              <DropdownMenuItem disabled={pending} onClick={() => void run(() => cancelGymMarketplaceReservation(reservation.id))}>
                Cancel
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}

function PaymentDeadline({ deadline }: { deadline: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = new Date(deadline).getTime() - now;
  const minutes = Math.max(0, Math.floor(remaining / 60000));
  const seconds = Math.max(0, Math.floor((remaining % 60000) / 1000));
  return (
    <p className="text-sm">
      Deadline {formatMarketplaceTime(deadline)}
      {remaining > 0 ? ` · ${minutes}m ${seconds}s` : ". The payment deadline has passed. The server decides expiry."}
    </p>
  );
}
