"use client";

import { Plus, Search } from "lucide-react";
import { useState } from "react";
import {
  EMPTY_TEMPLATE_FILTERS,
  filterTemplates,
  isFiltering,
  templateCountLabel,
  type ChannelFilter,
  type TemplateFilters,
  type TemplateStatusFilter,
} from "@/features/communications/components/admin/communications-model";
import { channelLabel } from "@/features/communications/constants";
import { QueryResult } from "@/components/layout/page-states";
import { StatusPill } from "@/components/layout/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { CHANNELS, type MessageTemplate } from "@/features/communications/types/communication";

const CHANNEL_ITEMS: { value: ChannelFilter; label: string }[] = [
  { value: "all", label: "All channels" },
  ...CHANNELS.map((channel) => ({ value: channel, label: channelLabel(channel) })),
];

const STATUS_ITEMS: { value: TemplateStatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

function parseChannel(value: unknown): ChannelFilter {
  return typeof value === "string" && (CHANNELS as readonly string[]).includes(value) ? (value as ChannelFilter) : "all";
}

function parseStatus(value: unknown): TemplateStatusFilter {
  return value === "active" || value === "inactive" ? value : "all";
}

export function TemplatesToolbar({
  filters,
  onChange,
}: {
  filters: TemplateFilters;
  onChange: (next: TemplateFilters) => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative sm:w-72">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search templates"
          placeholder="Search templates..."
          autoComplete="off"
          className="h-9 pl-8"
          value={filters.query}
          onChange={(event) => onChange({ ...filters, query: event.target.value })}
        />
      </div>
      <Select
        items={CHANNEL_ITEMS}
        value={filters.channel}
        onValueChange={(value) => onChange({ ...filters, channel: parseChannel(value) })}
      >
        <SelectTrigger className="h-9 w-full sm:w-40" aria-label="Filter by channel">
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
      <Select
        items={STATUS_ITEMS}
        value={filters.status}
        onValueChange={(value) => onChange({ ...filters, status: parseStatus(value) })}
      >
        <SelectTrigger className="h-9 w-full sm:w-40" aria-label="Filter by status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function NoTemplates({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <div className="space-y-1">
        <p className="font-medium">No communication templates</p>
        <p className="text-sm text-muted-foreground">Create a template to start managing your gym communications.</p>
      </div>
      <Button type="button" className="h-9" onClick={onNew}>
        <Plus />
        New template
      </Button>
    </div>
  );
}

export function MessageTemplatesSection({
  templates,
  onNew,
  onEdit,
}: {
  templates: {
    data: { templates: MessageTemplate[] } | undefined;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  onNew: () => void;
  onEdit: (template: MessageTemplate) => void;
}) {
  const [filters, setFilters] = useState<TemplateFilters>(EMPTY_TEMPLATE_FILTERS);
  const all = templates.data?.templates ?? [];
  const rows = filterTemplates(all, filters);

  return (
    <section className="space-y-4" aria-labelledby="templates-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 id="templates-heading" className="text-xl font-semibold tracking-tight">
            Templates
          </h2>
          <p className="text-sm text-muted-foreground">Create and manage reusable messages for gym communications.</p>
        </div>
        <Button type="button" variant="outline" className="h-9 shrink-0" onClick={onNew}>
          <Plus />
          New template
        </Button>
      </div>
      <QueryResult
        isLoading={templates.isLoading}
        isError={templates.isError}
        error={templates.error}
        onRetry={() => void templates.refetch()}
      >
        {templates.data && all.length === 0 ? (
          <NoTemplates onNew={onNew} />
        ) : templates.data ? (
          <div className="space-y-3">
            {all.length > 1 ? (
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <TemplatesToolbar filters={filters} onChange={setFilters} />
                <p className="text-sm text-muted-foreground">{templateCountLabel(rows.length, all.length)}</p>
              </div>
            ) : null}
            {rows.length === 0 ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-5 py-5">
                <p className="text-sm text-muted-foreground">No templates match these filters.</p>
                {isFiltering(filters) ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => setFilters(EMPTY_TEMPLATE_FILTERS)}>
                    Clear filters
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <Table className="min-w-[44rem]">
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="h-10 px-5 text-xs text-muted-foreground">Template</TableHead>
                      <TableHead className="h-10 px-3 text-xs text-muted-foreground">Channel</TableHead>
                      <TableHead className="h-10 px-3 text-xs text-muted-foreground">Status</TableHead>
                      <TableHead className="h-10 px-3 text-xs text-muted-foreground">Created</TableHead>
                      <TableHead className="h-10 px-5 text-right text-xs text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((template) => (
                      <TableRow key={template.id} className="h-16">
                        <TableCell className="max-w-md px-5">
                          <p className="font-medium">{template.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{template.body}</p>
                        </TableCell>
                        <TableCell className="px-3">{channelLabel(template.channel)}</TableCell>
                        <TableCell className="px-3">
                          <StatusPill
                            label={template.isActive ? "Active" : "Inactive"}
                            tone={template.isActive ? "success" : "muted"}
                          />
                        </TableCell>
                        <TableCell className="px-3 tabular-nums text-muted-foreground">
                          {formatDateTime(template.createdAt)}
                        </TableCell>
                        <TableCell className="px-5 text-right">
                          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(template)}>
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        ) : null}
      </QueryResult>
    </section>
  );
}
