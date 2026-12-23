import { StatusText } from "@/components/layout/status-text";
import { formatPaise } from "@/lib/format";
import {
  ADDON_INTERVALS,
  addonNotices,
  catalogIntervalPrice,
  formatAddonWhen,
  intervalLabel,
  separateCatalogPrice,
} from "@/features/marketplace/addon/lib/addon";
import type { MarketplaceAddonView } from "@/features/marketplace/addon/types/marketplace-addon";

export function AddonSummary({ view }: { view: MarketplaceAddonView }) {
  const notices = addonNotices(view);
  const catalogPrice = separateCatalogPrice(view);
  const subscription = view.subscription;
  const catalog = view.catalog;
  const showPurchasePrice = subscription !== null && subscription.source !== "complimentary" && subscription.pricePaise !== null;

  return (
    <section className="rounded-xl border border-border bg-card px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Marketplace add-on</h2>
        <StatusText label={view.addonActive ? "Active" : "Not active"} tone={view.addonActive ? "success" : "warning"} />
      </div>

      <dl className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-3">
        <Field label="Base subscription" value={view.baseSubscriptionStatus.replaceAll("_", " ")} />
        <Field label="Included in plan" value={view.includedInPlan ? "Yes" : "No"} />
        <Field label="Purchased separately" value={view.purchasedSeparately ? "Yes" : "No"} />
      </dl>

      {notices.length > 0 ? (
        <ul className="mt-4 space-y-1">
          {notices.map((notice) => (
            <li key={notice.id} className="text-sm text-muted-foreground">{notice.text}</li>
          ))}
        </ul>
      ) : null}

      <div className="mt-5 border-t border-border pt-5">
        <h3 className="text-sm font-medium">Current period</h3>
        {subscription ? (
          <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Source" value={subscription.source} />
            <Field label="Status" value={subscription.status.replaceAll("_", " ")} />
            <Field label="From" value={formatAddonWhen(subscription.validFrom)} />
            <Field label="Until" value={formatAddonWhen(subscription.validUntil)} />
            {showPurchasePrice && subscription.pricePaise !== null ? (
              <Field label="Price for this period" value={formatPaise(subscription.pricePaise)} />
            ) : null}
          </dl>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No add-on period.</p>
        )}
        {showPurchasePrice && catalogPrice !== null ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Current catalog price {formatPaise(catalogPrice)}. This does not change the price of the current period.
          </p>
        ) : null}
        {view.pendingPayment ? (
          <p className="mt-3 text-sm">
            {view.pendingPayment.pricePaise === null
              ? "Waiting for the platform to confirm payment."
              : `Waiting for the platform to confirm payment of ${formatPaise(view.pendingPayment.pricePaise)}.`}
          </p>
        ) : null}
        {view.renewal ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Locked price {formatPaise(view.renewal.pricePaise)} for {intervalLabel(view.renewal.billingInterval)}.
            {view.renewal.validUntil ? ` Until ${formatAddonWhen(view.renewal.validUntil)}.` : ""}
            {" "}Renewal is confirmed by the platform.
          </p>
        ) : null}
      </div>

      {catalog ? (
        <dl className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 xl:grid-cols-4">
          {ADDON_INTERVALS.map((interval) => (
            <div key={interval}>
              <dt className="text-sm text-muted-foreground">{intervalLabel(interval)}</dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{formatPaise(catalogIntervalPrice(catalog, interval))}</dd>
            </div>
          ))}
          <div>
            <dt className="text-sm text-muted-foreground">Trial days</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{catalog.trialDays}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium capitalize">{value}</dd>
    </div>
  );
}
