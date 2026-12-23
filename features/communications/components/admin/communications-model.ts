import type { FinanceRange } from "@/lib/finance-range";
import type { Channel, ChannelCount, CommunicationAnalytics, MessageTemplate } from "@/features/communications/types/communication";
import { CHANNELS } from "@/features/communications/types/communication";

export type ChannelFilter = Channel | "all";
export type TemplateStatusFilter = "all" | "active" | "inactive";

export interface TemplateFilters {
  query: string;
  channel: ChannelFilter;
  status: TemplateStatusFilter;
}

export const EMPTY_TEMPLATE_FILTERS: TemplateFilters = { query: "", channel: "all", status: "all" };

/** Search covers the template name and its message. Filters narrow the list and keep its order. */
export function filterTemplates(
  templates: readonly MessageTemplate[],
  filters: TemplateFilters,
): MessageTemplate[] {
  const query = filters.query.trim().toLowerCase();
  return templates.filter((template) => {
    if (filters.channel !== "all" && template.channel !== filters.channel) {
      return false;
    }
    if (filters.status === "active" && !template.isActive) {
      return false;
    }
    if (filters.status === "inactive" && template.isActive) {
      return false;
    }
    if (query === "") {
      return true;
    }
    return template.name.toLowerCase().includes(query) || template.body.toLowerCase().includes(query);
  });
}

export function activeTemplateCount(templates: readonly MessageTemplate[]): number {
  return templates.filter((template) => template.isActive).length;
}

export function isFiltering(filters: TemplateFilters): boolean {
  return filters.query.trim() !== "" || filters.channel !== "all" || filters.status !== "all";
}

export interface DeliveryFilters extends FinanceRange {
  channel: ChannelFilter;
}

/**
 * Delivery rate is sent out of everything that was sent or failed. With no messages there is no rate.
 * The value is cut, not rounded, so a rate below 100% never reads as 100%.
 */
export function formatDeliveryRate(sent: number, failed: number): string {
  const total = sent + failed;
  if (total <= 0) {
    return "—";
  }
  const rate = Math.floor((sent / total) * 1000) / 10;
  return Number.isInteger(rate) ? `${rate}%` : `${rate.toFixed(1)}%`;
}

export function failedMessagesLabel(count: number): string {
  return count === 1 ? "1 failed message" : `${count} failed messages`;
}

/** Returned channels in a stable order. The API sends counts only for the channels it knows. */
export function orderedChannelRows(rows: readonly ChannelCount[]): ChannelCount[] {
  const rank = (channel: Channel) => CHANNELS.indexOf(channel);
  return [...rows].sort((a, b) => rank(a.channel) - rank(b.channel));
}

export function channelSent(analytics: CommunicationAnalytics | undefined, channel: Channel): number | null {
  if (!analytics) {
    return null;
  }
  return analytics.channels.find((row) => row.channel === channel)?.sent ?? 0;
}

export interface DeliverySummary {
  sent: number;
  failed: number;
  rows: ChannelCount[];
}

/** One channel narrows the rows and the totals. All channels use the totals the server sent. */
export function deliverySummary(analytics: CommunicationAnalytics, channel: ChannelFilter): DeliverySummary {
  const all = orderedChannelRows(analytics.channels);
  if (channel === "all") {
    return { sent: analytics.sent, failed: analytics.failed, rows: all };
  }
  const rows = all.filter((row) => row.channel === channel);
  return {
    sent: rows.reduce((sum, row) => sum + row.sent, 0),
    failed: rows.reduce((sum, row) => sum + row.failed, 0),
    rows,
  };
}

export function templateCountLabel(shown: number, total: number): string {
  if (shown === total) {
    return total === 1 ? "1 template" : `${total} templates`;
  }
  return `${shown} of ${total} templates`;
}
