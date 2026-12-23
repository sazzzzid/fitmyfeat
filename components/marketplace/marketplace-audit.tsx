"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/api/client";
import { getAdminMarketplaceAudit, getOwnerMarketplaceAudit } from "@/lib/api/marketplace-activity";
import { queryKeys } from "@/lib/api/query-keys";
import { jsonValueLines } from "@/lib/marketplace/activity";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import type { MarketplaceAuditEvent } from "@/types/marketplace-activity";

export function MarketplaceAudit({ scope }: { scope: "owner" | "admin" }) {
  const [selected, setSelected] = useState<MarketplaceAuditEvent | null>(null);
  const audit = useQuery({
    queryKey: scope === "owner" ? queryKeys.ownerMarketplaceAudit : queryKeys.adminMarketplaceAudit,
    queryFn: scope === "owner" ? getOwnerMarketplaceAudit : getAdminMarketplaceAudit,
  });
  if (audit.isPending) {
    return <LoadingBlock />;
  }
  if (audit.isError) {
    return <ErrorBlock message={getErrorMessage(audit.error)} onRetry={() => void audit.refetch()} />;
  }
  if (!audit.data || audit.data.events.length === 0) {
    return <EmptyBlock title="No audit events." />;
  }
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Actor</TableHead>
            {scope === "admin" ? <TableHead>Gym</TableHead> : null}
            <TableHead className="text-right">Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {audit.data.events.map((event, index) => (
            <TableRow key={`${event.timestamp}:${event.action}:${event.entityId ?? "none"}:${index}`}>
              <TableCell className="whitespace-nowrap">{formatMarketplaceTime(event.timestamp)}</TableCell>
              <TableCell>{event.action}</TableCell>
              <TableCell className="whitespace-normal">{event.entityType} · {event.entityId ?? "No entity id"}</TableCell>
              <TableCell>{event.actorId}</TableCell>
              {scope === "admin" ? <TableCell>{event.gymId ?? "None"}</TableCell> : null}
              <TableCell className="text-right">
                <Button type="button" variant="outline" size="sm" onClick={() => setSelected(event)}>Details</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selected?.action ?? "Audit event"}</DialogTitle>
          </DialogHeader>
          {selected ? (
            <div className="space-y-3 text-sm">
              <p>{selected.reason}</p>
              <ValueBlock label="Previous" value={selected.oldValue} />
              <ValueBlock label="Next" value={selected.newValue} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ValueBlock({ label, value }: { label: string; value: unknown }) {
  const lines = jsonValueLines(value);
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      {lines === null ? <p>None</p> : (
        <dl className="mt-1 space-y-1">
          {lines.map((line) => (
            <div key={line.key} className="flex flex-wrap gap-2">
              <dt className="text-muted-foreground">{line.key}</dt>
              <dd className="break-all">{line.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
