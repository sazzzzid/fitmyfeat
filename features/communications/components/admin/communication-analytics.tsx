"use client";

import { useState } from "react";
import {
  deliverySummary,
  failedMessagesLabel,
  formatDeliveryRate,
  type ChannelFilter,
  type DeliveryFilters,
} from "@/features/communications/components/admin/communications-model";
import { channelLabel } from "@/features/communications/constants";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { financeRangeError } from "@/lib/finance-range";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CHANNELS, type CommunicationAnalytics } from "@/features/communications/types/communication";

const CHANNEL_ITEMS: { value: ChannelFilter; label: string }[] = [
  { value: "all", label: "All channels" },
  ...CHANNELS.map((channel) => ({ value: channel, label: channelLabel(channel) })),
];

function parseChannel(value: unknown): ChannelFilter {
  return typeof value === "string" && (CHANNELS as readonly string[]).includes(value) ? (value as ChannelFilter) : "all";
}

function DeliveryToolbar({
  initial,
  applied,
  onApply,
}: {
  initial: DeliveryFilters;
  applied: DeliveryFilters;
  onApply: (next: DeliveryFilters) => void;
}) {
  const [draft, setDraft] = useState<DeliveryFilters>(applied);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      aria-label="Delivery filters"
      noValidate
      className="space-y-2 rounded-xl bg-muted/40 px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        const next = financeRangeError(draft.from, draft.to);
        setError(next);
        if (!next) {
          onApply(draft);
        }
      }}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="delivery-from" className="text-xs text-muted-foreground">
            Date range
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="delivery-from"
              type="date"
              autoComplete="off"
              aria-label="From date"
              className="h-9 w-full bg-card sm:w-40"
              value={draft.from}
              onChange={(event) => setDraft({ ...draft, from: event.target.value })}
            />
            <span className="text-muted-foreground" aria-hidden="true">
              →
            </span>
            <Input
              id="delivery-to"
              type="date"
              autoComplete="off"
              aria-label="To date"
              className="h-9 w-full bg-card sm:w-40"
              value={draft.to}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label id="delivery-channel-label" className="text-xs text-muted-foreground">
            Channel
          </Label>
          <Select
            items={CHANNEL_ITEMS}
            value={draft.channel}
            onValueChange={(value) => setDraft({ ...draft, channel: parseChannel(value) })}
          >
            <SelectTrigger className="h-9 w-full bg-card lg:w-44" aria-labelledby="delivery-channel-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CHANNEL_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" variant="outline" className="h-9 px-4">
            Apply
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-9 px-3"
            onClick={() => {
              setDraft(initial);
              setError(null);
              onApply(initial);
            }}
          >
            Reset
          </Button>
        </div>
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function Stat({ label, value, attention }: { label: string; value: string; attention?: boolean }) {
  return (
    <div className="flex-1 px-5 py-3 first:pl-0">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-2xl font-semibold tabular-nums", attention && "text-destructive")}>{value}</p>
    </div>
  );
}

function DeliveryBody({ analytics, channel }: { analytics: CommunicationAnalytics; channel: ChannelFilter }) {
  const summary = deliverySummary(analytics, channel);
  const failing = summary.rows.filter((row) => row.failed > 0);

  return (
    <div className="space-y-5">
      <div className="flex divide-x divide-border">
        <Stat label="Sent" value={formatCount(summary.sent)} />
        <Stat label="Failed" value={formatCount(summary.failed)} attention={summary.failed > 0} />
        <Stat label="Delivery rate" value={formatDeliveryRate(summary.sent, summary.failed)} />
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table className="min-w-[28rem]">
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-10 px-5 text-xs text-muted-foreground">Channel</TableHead>
              <TableHead className="h-10 px-3 text-right text-xs text-muted-foreground">Sent</TableHead>
              <TableHead className="h-10 px-3 text-right text-xs text-muted-foreground">Failed</TableHead>
              <TableHead className="h-10 px-5 text-right text-xs text-muted-foreground">Delivery rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.rows.map((row) => (
              <TableRow key={row.channel} className="h-12">
                <TableCell className="px-5 font-medium">{channelLabel(row.channel)}</TableCell>
                <TableCell className="px-3 text-right tabular-nums">{formatCount(row.sent)}</TableCell>
                <TableCell
                  className={cn(
                    "px-3 text-right tabular-nums",
                    row.failed > 0 && "font-medium text-destructive",
                  )}
                >
                  {formatCount(row.failed)}
                </TableCell>
                <TableCell className="px-5 text-right tabular-nums text-muted-foreground">
                  {formatDeliveryRate(row.sent, row.failed)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {summary.failed > 0 ? (
        <div className="space-y-1 rounded-xl border border-destructive/25 bg-destructive/5 px-5 py-4" role="status">
          <p className="text-sm font-semibold">Delivery issues</p>
          <p className="text-sm">{failedMessagesLabel(summary.failed)}</p>
          <p className="text-sm text-muted-foreground">Some messages failed to deliver during the selected period.</p>
          {failing.length > 0 ? (
            <p className="pt-1 text-xs text-muted-foreground">
              {failing.map((row) => `${channelLabel(row.channel)} ${formatCount(row.failed)}`).join(" · ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function CommunicationAnalyticsSection({
  initial,
  applied,
  onApply,
  analytics,
}: {
  initial: DeliveryFilters;
  applied: DeliveryFilters;
  onApply: (next: DeliveryFilters) => void;
  analytics: {
    data: CommunicationAnalytics | undefined;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
}) {
  return (
    <section className="space-y-4 border-t border-border pt-10" aria-labelledby="delivery-heading">
      <div className="space-y-1">
        <h2 id="delivery-heading" className="text-xl font-semibold tracking-tight">
          Delivery
        </h2>
        <p className="text-sm text-muted-foreground">
          Monitor message delivery performance across communication channels.
        </p>
        <p className="text-xs text-muted-foreground">
          Only delivery counts are shown. Message content and recipient details are not displayed.
        </p>
      </div>
      <DeliveryToolbar initial={initial} applied={applied} onApply={onApply} />
      <QueryResult
        isLoading={analytics.isLoading}
        isError={analytics.isError}
        error={analytics.error}
        onRetry={() => void analytics.refetch()}
      >
        {analytics.data ? <DeliveryBody analytics={analytics.data} channel={applied.channel} /> : null}
      </QueryResult>
    </section>
  );
}
