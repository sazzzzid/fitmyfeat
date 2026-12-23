"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { ReasonDialog } from "@/features/marketplace/support";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { updateMarketplaceSettings } from "@/features/marketplace/admin/api/admin.fetchers";
import { marketplaceAdminKeys } from "@/features/marketplace/admin/api/admin.keys";
import { useMarketplaceSettings } from "@/features/marketplace/admin/api/admin.hooks";

const DISABLE_COPY =
  "This stops new listings and reservations for every gym. Existing reservations stay and can still be fulfilled.";

export function AdminMarketplaceSettings() {
  const settings = useMarketplaceSettings();

  if (settings.isPending) {
    return <LoadingBlock />;
  }
  if (settings.isError) {
    return <ErrorBlock message={getErrorMessage(settings.error)} onRetry={() => void settings.refetch()} />;
  }
  if (!settings.data) {
    return null;
  }
  return <SettingsCard enabled={settings.data.enabled} current={settings.data.advancePercent ?? 10} />;
}

function SettingsCard({ enabled, current }: { enabled: boolean; current: number }) {
  const queryClient = useQueryClient();
  const [nextEnabled, setNextEnabled] = useState<boolean | null>(null);
  const [editing, setEditing] = useState(false);
  const [pendingPercent, setPendingPercent] = useState<number | null>(null);

  return (
    <section className="rounded-xl border border-border bg-card px-6 py-5">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Platform marketplace</h2>
          <StatusText label={enabled ? "On" : "Off"} tone={enabled ? "success" : "warning"} />
        </div>
        <Switch
          id="platform-marketplace"
          checked={enabled}
          aria-label="Platform marketplace"
          onCheckedChange={(value) => setNextEnabled(value === true)}
        />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Turning the platform switch on does not enable a gym.</p>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-5">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Advance percent</p>
          <p className="text-xl font-semibold tabular-nums">{current}%</p>
          <p className="text-sm text-muted-foreground">A change does not rewrite reservations already stored.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setEditing(true)}>Change advance</Button>
      </div>
      <ReasonDialog
        open={nextEnabled !== null}
        title={nextEnabled ? "Turn marketplace on" : "Turn marketplace off"}
        description={nextEnabled === false ? DISABLE_COPY : "This turns the platform switch on. It does not enable a gym by itself."}
        onOpenChange={(open) => {
          if (!open) {
            setNextEnabled(null);
          }
        }}
        onConfirm={async (reason) => {
          if (nextEnabled === null) {
            return;
          }
          await updateMarketplaceSettings({ enabled: nextEnabled, reason });
          toast.add({ title: "Marketplace settings saved", type: "success" });
          setNextEnabled(null);
          await queryClient.invalidateQueries({ queryKey: marketplaceAdminKeys.marketplace });
        }}
      />
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change advance</DialogTitle>
          </DialogHeader>
          {editing ? <AdvanceForm current={current} onValid={(percent) => { setEditing(false); setPendingPercent(percent); }} /> : null}
        </DialogContent>
      </Dialog>
      <ReasonDialog
        open={pendingPercent !== null}
        title="Save advance percent"
        onOpenChange={(open) => { if (!open) setPendingPercent(null); }}
        onConfirm={async (reason) => {
          if (pendingPercent === null) {
            return;
          }
          await updateMarketplaceSettings({ advancePercent: pendingPercent, reason });
          toast.add({ title: "Marketplace settings saved", type: "success" });
          setPendingPercent(null);
          await queryClient.invalidateQueries({ queryKey: marketplaceAdminKeys.marketplaceSettings });
        }}
      />
    </section>
  );
}

function AdvanceForm({ current, onValid }: { current: number; onValid: (percent: number) => void }) {
  const [percent, setPercent] = useState(String(current));
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!/^(0|[1-9]\d?|100)$/.test(percent.trim())) {
          setMessage("Advance percentage is not valid");
          return;
        }
        setMessage(null);
        onValid(Number(percent.trim()));
      }}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="advance-percent">Advance percent</Label>
        <input
          id="advance-percent"
          inputMode="numeric"
          value={percent}
          onChange={(event) => setPercent(event.target.value)}
          className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
        />
        <p className="text-sm text-muted-foreground">The current value is {current}%.</p>
      </div>
      <Button type="submit" className="w-fit">Save advance</Button>
    </form>
  );
}
