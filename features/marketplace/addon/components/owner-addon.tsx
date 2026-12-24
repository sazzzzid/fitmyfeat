"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { AddonSummary } from "@/features/marketplace/addon/components/addon-summary";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { ROUTES } from "@/constants/routes";
import { formatRupees } from "@/lib/format";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import {
  requestGymMarketplaceAddon,
  startGymMarketplaceAddonTrial,
} from "@/features/marketplace/addon/api/addon.fetchers";
import { addonKeys } from "@/features/marketplace/addon/api/addon.keys";
import { marketplaceSharedKeys } from "@/features/marketplace/shared";
import {
  ADDON_INTERVALS,
  canRequestAddon,
  catalogIntervalPrice,
  intervalLabel,
  ownerPurchaseBlock,
} from "@/features/marketplace/addon/lib/addon";
import type { AddonBillingInterval, MarketplaceAddonView } from "@/features/marketplace/addon/types/marketplace-addon";
import { useGymMarketplaceAddon } from "@/features/marketplace/addon/api/addon.hooks";

export function OwnerMarketplaceAddon() {
  const queryClient = useQueryClient();
  const addon = useGymMarketplaceAddon();

  async function apply(view: MarketplaceAddonView) {
    queryClient.setQueryData(addonKeys.gymMarketplaceAddon, view);
    await queryClient.invalidateQueries({ queryKey: marketplaceSharedKeys.gymMarketplace });
  }

  if (addon.isPending) {
    return <LoadingBlock />;
  }
  if (addon.isError && isStatus(addon.error, 404)) {
    const message = getErrorMessage(addon.error);
    if (message === API_MESSAGES.gymNotFound) {
      return <EmptyBlock title={API_MESSAGES.gymNotFound} description="This account has no gym." />;
    }
    return <EmptyBlock title={message} />;
  }
  if (addon.isError) {
    return <ErrorBlock message={getErrorMessage(addon.error)} onRetry={() => void addon.refetch()} />;
  }
  if (!addon.data) {
    return null;
  }
  return <OwnerAddonView view={addon.data} onApply={apply} onRetry={() => addon.refetch()} />;
}

function OwnerAddonView({
  view,
  onApply,
  onRetry,
}: {
  view: MarketplaceAddonView;
  onApply: (view: MarketplaceAddonView) => Promise<void>;
  onRetry: () => Promise<unknown>;
}) {
  const [requesting, setRequesting] = useState(false);
  const [interval, setInterval] = useState<AddonBillingInterval>("monthly");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"request" | "trial" | null>(null);
  const catalog = view.catalog;
  const block = ownerPurchaseBlock(view);
  const canRequest = canRequestAddon(view) && catalog !== null;
  const selectedPrice = catalog ? catalogIntervalPrice(catalog, interval) : null;

  return (
    <div className="space-y-8">
      <AddonSummary view={view} />
      {block ? <p className="text-sm">{block}</p> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {canRequest && catalog && selectedPrice !== null ? (
        <>
          <Button type="button" onClick={() => setRequesting(true)} disabled={pending !== null}>Request add-on</Button>
          <Dialog open={requesting} onOpenChange={setRequesting}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Request add-on</DialogTitle>
              </DialogHeader>
              {requesting ? (
                <form
                  className="grid gap-4"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    setPending("request");
                    setMessage(null);
                    void requestGymMarketplaceAddon(interval)
                      .then(async (next) => {
                        toast.add({ title: "Marketplace add-on requested", type: "success" });
                        setRequesting(false);
                        await onApply(next);
                      })
                      .catch(async (error: unknown) => {
                        if (isStatus(error, 409)) {
                          await onRetry();
                        }
                        setMessage(getErrorMessage(error));
                      })
                      .finally(() => setPending(null));
                  }}
                >
                  {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
                  <ChoiceSelect
                    id="owner-addon-interval"
                    label="Billing interval"
                    value={interval}
                    items={ADDON_INTERVALS.map((item) => ({
                      value: item,
                      label: `${intervalLabel(item)} ${formatRupees(catalogIntervalPrice(catalog, item))}`,
                    }))}
                    onChange={(value) => setInterval(value === "quarterly" || value === "yearly" ? value : "monthly")}
                  />
                  <Button type="submit" disabled={pending !== null} className="w-fit">
                    {pending === "request" ? "Requesting" : `Request ${intervalLabel(interval)} at ${formatRupees(selectedPrice)}`}
                  </Button>
                </form>
              ) : null}
            </DialogContent>
          </Dialog>
        </>
      ) : null}
      {view.trialAvailable ? (
        <Button
          type="button"
          variant="outline"
          disabled={pending !== null}
          onClick={() => {
            setPending("trial");
            setMessage(null);
            void startGymMarketplaceAddonTrial()
              .then(async (next) => {
                toast.add({ title: "Marketplace trial started", type: "success" });
                await onApply(next);
              })
              .catch(async (error: unknown) => {
                if (isStatus(error, 409)) {
                  await onRetry();
                }
                setMessage(getErrorMessage(error));
              })
              .finally(() => setPending(null));
          }}
        >
          {pending === "trial" ? "Starting" : "Start trial"}
        </Button>
      ) : null}
      <p className="text-sm">
        <Link href={ROUTES.ownerMarketplace} className="text-primary-strong underline-offset-4 hover:underline">
          Marketplace status
        </Link>
      </p>
    </div>
  );
}
