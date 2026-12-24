"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  addonCatalogSchema,
  catalogCreateBody,
  catalogFormValues,
  catalogPatch,
  emptyCatalogForm,
  type AddonCatalogValues,
} from "@/features/marketplace/addon/components/addon-form";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { createMarketplaceAddon, updateMarketplaceAddon } from "@/features/marketplace/addon/api/addon.fetchers";
import { addonKeys } from "@/features/marketplace/addon/api/addon.keys";
import { ADDON_INTERVALS, catalogIntervalPrice, intervalLabel } from "@/features/marketplace/addon/lib/addon";
import { formatRupees } from "@/lib/format";
import type { MarketplaceAddonCatalog } from "@/features/marketplace/addon/types/marketplace-addon";
import { useMarketplaceAddon } from "@/features/marketplace/addon/api/addon.hooks";

export function AdminAddonCatalog() {
  const queryClient = useQueryClient();
  const [conflict, setConflict] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const catalog = useMarketplaceAddon();

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: addonKeys.marketplaceAddon });
  }

  if (catalog.isPending) {
    return <LoadingBlock />;
  }
  if (catalog.isError && isStatus(catalog.error, 404)) {
    return (
      <div className="space-y-4">
        {conflict ? <p className="text-sm text-destructive" role="alert">{conflict}</p> : null}
        <EmptyBlock title="No marketplace add-on yet." />
        <Button type="button" onClick={() => setEditing(true)}>Create add-on</Button>
        <CatalogDialog
          open={editing}
          title="Create add-on"
          onOpenChange={setEditing}
        >
          <CatalogForm
            mode="create"
            values={emptyCatalogForm()}
            onSubmit={async (values) => {
              try {
                const created = await createMarketplaceAddon(catalogCreateBody(values));
                queryClient.setQueryData(addonKeys.marketplaceAddon, created);
                toast.add({ title: "Marketplace add-on saved", type: "success" });
                setConflict(null);
                setEditing(false);
                await refresh();
              } catch (error) {
                if (isStatus(error, 409)) {
                  setConflict(getErrorMessage(error));
                  await refresh();
                }
                throw error;
              }
            }}
          />
        </CatalogDialog>
      </div>
    );
  }
  if (catalog.isError) {
    return <ErrorBlock message={getErrorMessage(catalog.error)} onRetry={() => void catalog.refetch()} />;
  }
  if (!catalog.data) {
    return null;
  }
  return (
    <div className="space-y-4">
      {conflict ? <p className="text-sm text-destructive" role="alert">{conflict}</p> : null}
      <CatalogSummary catalog={catalog.data} />
      <Button type="button" onClick={() => setEditing(true)}>Edit add-on</Button>
      <CatalogDialog open={editing} title="Edit add-on" onOpenChange={setEditing}>
        <CatalogForm
          key={JSON.stringify(catalog.data)}
          mode="edit"
          catalog={catalog.data}
          values={catalogFormValues(catalog.data)}
          onSubmit={async (values) => {
            const patch = catalogPatch(catalog.data, values);
            if ("error" in patch) {
              throw new Error(patch.error);
            }
            const updated = await updateMarketplaceAddon(patch);
            queryClient.setQueryData(addonKeys.marketplaceAddon, updated);
            toast.add({ title: "Marketplace add-on saved", type: "success" });
            setEditing(false);
            await refresh();
          }}
        />
      </CatalogDialog>
    </div>
  );
}

function CatalogSummary({ catalog }: { catalog: MarketplaceAddonCatalog }) {
  return (
    <div className="space-y-3">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ADDON_INTERVALS.map((item) => (
          <div key={item} className="rounded-xl border border-border bg-card px-4 py-3">
            <dt className="text-sm text-muted-foreground">{intervalLabel(item)}</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{formatRupees(catalogIntervalPrice(catalog, item))}</dd>
          </div>
        ))}
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <dt className="text-sm text-muted-foreground">Trial days</dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{catalog.trialDays}</dd>
        </div>
      </dl>
      <StatusText label={catalog.isActive ? "Available to new customers" : "Not available to new customers"} tone={catalog.isActive ? "success" : "muted"} />
      <p className="text-sm text-muted-foreground">Saving a new price does not change add-ons that were already purchased.</p>
    </div>
  );
}

function CatalogDialog({
  open,
  title,
  onOpenChange,
  children,
}: {
  open: boolean;
  title: string;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {open ? children : null}
      </DialogContent>
    </Dialog>
  );
}

function CatalogForm({
  mode,
  catalog,
  values,
  onSubmit,
}: {
  mode: "create" | "edit";
  catalog?: MarketplaceAddonCatalog;
  values: AddonCatalogValues;
  onSubmit: (values: AddonCatalogValues) => Promise<void>;
}) {
  const form = useForm<AddonCatalogValues>({
    resolver: zodResolver(addonCatalogSchema),
    defaultValues: values,
  });
  const [available, setAvailable] = useState(values.isActive);
  const [message, setMessage] = useState<string | null>(null);
  const errors = form.formState.errors;

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (submitted) => {
        setMessage(null);
        try {
          await onSubmit({ ...submitted, isActive: available, reason: submitted.reason });
          form.reset({ ...submitted, isActive: available, reason: "" });
        } catch (error) {
          setMessage(error instanceof Error && !( "statusCode" in error) && error.message !== "Something went wrong."
            ? error.message
            : getErrorMessage(error));
        }
      })}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField id="addon-monthly" label="Monthly price (₹)" inputMode="decimal" error={errors.monthlyRupees?.message} {...form.register("monthlyRupees")} />
      <FormField id="addon-quarterly" label="Quarterly price (₹)" inputMode="decimal" error={errors.quarterlyRupees?.message} {...form.register("quarterlyRupees")} />
      <FormField id="addon-yearly" label="Yearly price (₹)" inputMode="decimal" error={errors.yearlyRupees?.message} {...form.register("yearlyRupees")} />
      <p className="text-sm text-muted-foreground">Saving a new price does not change add-ons that were already purchased.</p>
      <FormField id="addon-trial-days" label="Trial days" inputMode="numeric" error={errors.trialDays?.message} {...form.register("trialDays")} />
      {mode === "edit" && catalog ? (
        <Label className="items-start gap-2 font-normal">
          <Switch
            checked={available}
            onCheckedChange={(checked) => {
              const next = checked === true;
              setAvailable(next);
              form.setValue("isActive", next);
            }}
          />
          <span>
            <span className="block">Available to new customers</span>
            <span className="mt-1 block text-sm text-muted-foreground">Turning it off does not cancel current subscriptions.</span>
          </span>
        </Label>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="addon-reason">Reason</Label>
        <Textarea id="addon-reason" maxLength={500} {...form.register("reason")} />
        {errors.reason ? <p className="text-sm text-destructive">{errors.reason.message}</p> : null}
      </div>
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-fit">
        {form.formState.isSubmitting ? "Saving" : mode === "create" ? "Create add-on" : "Save add-on"}
      </Button>
    </form>
  );
}
