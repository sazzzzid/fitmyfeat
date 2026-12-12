"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AddonSummary } from "@/components/marketplace/addon-summary";
import { complimentarySchema, type ComplimentaryValues } from "@/components/marketplace/addon-form";
import { reasonSchema, type ReasonValues } from "@/components/marketplace/marketplace-form";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { ROUTES } from "@/constants/routes";
import { formatPaise } from "@/lib/format";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getMarketplaceGyms } from "@/lib/api/marketplace";
import {
  assignMarketplaceAddon,
  getMarketplaceGymAddon,
  getMarketplaceGymAddonHistory,
  grantComplimentaryMarketplaceAddon,
  markMarketplaceAddonPaid,
  reactivateMarketplaceAddon,
  renewMarketplaceAddon,
  revokeMarketplaceAddon,
  startMarketplaceAddonTrial,
  suspendMarketplaceAddon,
} from "@/lib/api/marketplace-addon";
import { queryKeys } from "@/lib/api/query-keys";
import {
  ADDON_INTERVALS,
  addonActionLabel,
  catalogIntervalPrice,
  complimentaryExpiresAt,
  formatAddonWhen,
  intervalLabel,
  primaryAdminAddonAction,
  visibleAdminAddonActions,
  type AdminAddonAction,
} from "@/lib/marketplace/addon";
import { gymListName } from "@/lib/marketplace/rules";
import type { AddonBillingInterval, MarketplaceAddonHistory, MarketplaceAddonView } from "@/types/marketplace-addon";

const REVOKE_COPY = "This stops marketplace access. Existing reservations stay and can still be fulfilled.";

export function AdminGymAddon({ gymId }: { gymId: string }) {
  const queryClient = useQueryClient();
  const gyms = useQuery({ queryKey: queryKeys.marketplaceGyms, queryFn: getMarketplaceGyms });
  const addon = useQuery({
    queryKey: queryKeys.marketplaceGymAddon(gymId),
    queryFn: () => getMarketplaceGymAddon(gymId),
    enabled: gymId.length > 0,
  });
  const history = useQuery({
    queryKey: queryKeys.marketplaceGymAddonHistory(gymId),
    queryFn: () => getMarketplaceGymAddonHistory(gymId),
    enabled: gymId.length > 0,
  });
  const gym = gyms.data?.gyms.find((item) => item.gymId === gymId);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.marketplaceGymAddon(gymId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.marketplaceGymAddonHistory(gymId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.marketplaceGyms });
  }

  if (gymId.length === 0) {
    return <EmptyBlock title={API_MESSAGES.gymNotFound} />;
  }
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        <Link href={ROUTES.adminMarketplaceGyms} className="text-primary-strong underline-offset-4 hover:underline">Gyms</Link>
        {gym ? ` / ${gymListName(gym)}` : null}
      </p>
      {addon.isPending ? <LoadingBlock /> : null}
      {addon.isError ? <ErrorBlock message={getErrorMessage(addon.error)} onRetry={() => void addon.refetch()} /> : null}
      {addon.data ? <AddonActions gymId={gymId} view={addon.data} onChanged={refresh} /> : null}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">History</h2>
        {history.isPending ? <LoadingBlock /> : null}
        {history.isError ? <ErrorBlock message={getErrorMessage(history.error)} onRetry={() => void history.refetch()} /> : null}
        {history.data ? <AddonHistory history={history.data} /> : null}
      </section>
    </div>
  );
}

function AddonActions({
  gymId,
  view,
  onChanged,
}: {
  gymId: string;
  view: MarketplaceAddonView;
  onChanged: () => Promise<void>;
}) {
  const actions = visibleAdminAddonActions(view);
  const primary = primaryAdminAddonAction(actions);
  const menu = actions.filter((action) => action !== primary);
  const [pending, setPending] = useState<AdminAddonAction | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [complimentaryOpen, setComplimentaryOpen] = useState(false);

  async function run(action: AdminAddonAction, reason: string, billingInterval: AddonBillingInterval = "monthly") {
    try {
      if (action === "assign") {
        await assignMarketplaceAddon(gymId, { billingInterval, reason });
      } else if (action === "mark-paid") {
        await markMarketplaceAddonPaid(gymId, reason);
      } else if (action === "renew") {
        await renewMarketplaceAddon(gymId, reason);
      } else if (action === "suspend") {
        await suspendMarketplaceAddon(gymId, reason);
      } else if (action === "reactivate") {
        await reactivateMarketplaceAddon(gymId, reason);
      } else if (action === "revoke") {
        await revokeMarketplaceAddon(gymId, reason);
      } else if (action === "trial") {
        await startMarketplaceAddonTrial(gymId, reason);
      }
      toast.add({ title: "Marketplace add-on updated", type: "success" });
      setPending(null);
      await onChanged();
    } catch (error) {
      if (isStatus(error, 409)) {
        await onChanged();
      }
      throw error;
    }
  }

  function start(action: AdminAddonAction) {
    if (action === "assign") {
      setAssigning(true);
      return;
    }
    if (action === "complimentary") {
      setComplimentaryOpen(true);
      return;
    }
    setPending(action);
  }

  return (
    <div className="space-y-6">
      <AddonSummary view={view} />
      <div className="flex flex-wrap gap-2">
        {primary ? (
          <Button type="button" onClick={() => start(primary)}>{actionLabel(primary, view)}</Button>
        ) : null}
        {menu.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button type="button" variant="outline" />}>
              Actions
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {menu.map((action) => (
                <DropdownMenuItem key={action} variant={action === "revoke" ? "destructive" : "default"} onClick={() => start(action)}>
                  {actionLabel(action, view)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <AssignDialog
        open={assigning}
        catalog={view.catalog}
        onOpenChange={setAssigning}
        onConfirm={async (billingInterval, reason) => {
          await run("assign", reason, billingInterval);
          setAssigning(false);
        }}
      />
      <ReasonDialog
        open={pending !== null}
        title={pending === "revoke" ? "Revoke add-on" : "Update add-on"}
        description={pending === "revoke" ? REVOKE_COPY : undefined}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
          }
        }}
        onConfirm={async (reason) => {
          if (pending) {
            await run(pending, reason);
          }
        }}
      />
      <ComplimentaryDialog
        open={complimentaryOpen}
        onOpenChange={setComplimentaryOpen}
        onConfirm={async (expiresAt, reason) => {
          try {
            await grantComplimentaryMarketplaceAddon(gymId, { expiresAt, reason });
            toast.add({ title: "Marketplace add-on updated", type: "success" });
            setComplimentaryOpen(false);
            await onChanged();
          } catch (error) {
            if (isStatus(error, 409)) {
              await onChanged();
            }
            throw error;
          }
        }}
      />
    </div>
  );
}

function actionLabel(action: AdminAddonAction, view: MarketplaceAddonView): string {
  if (action === "mark-paid" && view.pendingPayment) {
    return markPaidLabel(view.pendingPayment);
  }
  if (action === "renew" && view.renewal) {
    return `Renew at ${formatPaise(view.renewal.pricePaise)}`;
  }
  if (action === "complimentary") {
    return "Grant complimentary";
  }
  if (action === "trial") {
    return "Start trial";
  }
  if (action === "reactivate") {
    return "Reactivate";
  }
  if (action === "suspend") {
    return "Suspend";
  }
  if (action === "revoke") {
    return "Revoke";
  }
  return "Assign";
}

function AssignDialog({
  open,
  catalog,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  catalog: MarketplaceAddonView["catalog"];
  onOpenChange: (open: boolean) => void;
  onConfirm: (interval: AddonBillingInterval, reason: string) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign add-on</DialogTitle>
        </DialogHeader>
        {open ? <AssignForm catalog={catalog} onCancel={() => onOpenChange(false)} onConfirm={onConfirm} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AssignForm({
  catalog,
  onCancel,
  onConfirm,
}: {
  catalog: MarketplaceAddonView["catalog"];
  onCancel: () => void;
  onConfirm: (interval: AddonBillingInterval, reason: string) => Promise<void>;
}) {
  const [interval, setInterval] = useState<AddonBillingInterval>("monthly");
  const form = useForm<ReasonValues>({
    resolver: zodResolver(reasonSchema),
    defaultValues: { reason: "" },
  });
  const price = catalog ? catalogIntervalPrice(catalog, interval) : null;

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await onConfirm(interval, values.reason.trim());
          form.reset({ reason: "" });
        } catch (error) {
          form.setError("root", { message: getErrorMessage(error) });
        }
      })}
    >
      {form.formState.errors.root ? <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p> : null}
      <ChoiceSelect
        id="addon-assign-interval"
        label="Billing interval"
        value={interval}
        items={ADDON_INTERVALS.map((item) => ({
          value: item,
          label: priceLabel(item, catalog ? catalogIntervalPrice(catalog, item) : null),
        }))}
        onChange={(value) => setInterval(value === "quarterly" || value === "yearly" ? value : "monthly")}
      />
      <div className="space-y-2">
        <Label htmlFor="addon-assign-reason">Reason</Label>
        <Textarea id="addon-assign-reason" maxLength={500} {...form.register("reason")} />
        {form.formState.errors.reason ? <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p> : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving" : price === null ? `Assign ${intervalLabel(interval)}` : `Assign ${intervalLabel(interval)} at ${formatPaise(price)}`}
        </Button>
      </DialogFooter>
    </form>
  );
}

function markPaidLabel(pending: NonNullable<MarketplaceAddonView["pendingPayment"]>): string {
  const interval = intervalLabel(pending.billingInterval);
  return pending.pricePaise === null ? `Mark paid ${interval}` : `Mark paid ${interval} ${formatPaise(pending.pricePaise)}`;
}

function priceLabel(interval: AddonBillingInterval, price: number | null): string {
  return price === null ? intervalLabel(interval) : `${intervalLabel(interval)} ${formatPaise(price)}`;
}

function ComplimentaryDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (expiresAt: string, reason: string) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grant complimentary access</DialogTitle>
          <DialogDescription>The end must be in the future. This grant has no price.</DialogDescription>
        </DialogHeader>
        {open ? (
          <ComplimentaryForm
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ComplimentaryForm({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: (expiresAt: string, reason: string) => Promise<void>;
}) {
  const form = useForm<ComplimentaryValues>({
    resolver: zodResolver(complimentarySchema),
    defaultValues: { reason: "", expiresAt: "" },
  });
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const expiresAt = complimentaryExpiresAt(values.expiresAt);
        if (typeof expiresAt !== "string") {
          setMessage(expiresAt.error);
          return;
        }
        setMessage(null);
        try {
          await onConfirm(expiresAt, values.reason.trim());
          form.reset({ reason: "", expiresAt: "" });
        } catch (error) {
          setMessage(getErrorMessage(error));
        }
      })}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="addon-expires">Ends</Label>
        <input
          id="addon-expires"
          type="datetime-local"
          className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          {...form.register("expiresAt")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="addon-complimentary-reason">Reason</Label>
        <Textarea id="addon-complimentary-reason" maxLength={500} {...form.register("reason")} />
        {form.formState.errors.reason ? <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p> : null}
        {form.formState.errors.expiresAt ? <p className="text-sm text-destructive">{form.formState.errors.expiresAt.message}</p> : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving" : "Grant"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function AddonHistory({ history }: { history: MarketplaceAddonHistory }) {
  return (
    <div className="space-y-6">
      {history.changes.length === 0 ? <EmptyBlock title="No add-on changes." /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.changes.map((change) => (
              <TableRow key={change.id}>
                <TableCell>{formatAddonWhen(change.createdAt)}</TableCell>
                <TableCell>{change.actorEmail}</TableCell>
                <TableCell>{addonActionLabel(change.action)}</TableCell>
                <TableCell className="whitespace-normal">{change.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <h3 className="text-sm font-semibold">Subscriptions</h3>
      {history.subscriptions.length === 0 ? <EmptyBlock title="No add-on subscriptions." /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Source</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Validity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.subscriptions.map((subscription) => (
              <TableRow key={subscription.id}>
                <TableCell className="capitalize">{subscription.source}</TableCell>
                <TableCell className="capitalize">{subscription.status.replaceAll("_", " ")}</TableCell>
                <TableCell>{subscription.pricePaise === null ? "None" : formatPaise(subscription.pricePaise)}</TableCell>
                <TableCell className="whitespace-normal">
                  {formatAddonWhen(subscription.validFrom)} to {formatAddonWhen(subscription.validUntil)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
