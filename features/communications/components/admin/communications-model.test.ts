import { describe, expect, it } from "vitest";
import {
  EMPTY_TEMPLATE_FILTERS,
  activeTemplateCount,
  channelSent,
  deliverySummary,
  failedMessagesLabel,
  filterTemplates,
  formatDeliveryRate,
  isFiltering,
  orderedChannelRows,
  templateCountLabel,
} from "@/features/communications/components/admin/communications-model";
import type { CommunicationAnalytics, MessageTemplate } from "@/features/communications/types/communication";

function template(id: string, channel: MessageTemplate["channel"], name: string, body: string, isActive = true): MessageTemplate {
  return { id, channel, name, body, isActive, createdAt: "2026-11-23T05:07:00.000Z" };
}

const TEMPLATES = [
  template("1", "whatsapp", "Welcome", "Hello {{memberName}}"),
  template("2", "sms", "Expiry reminder", "Your plan ends on {{endDate}}", false),
  template("3", "whatsapp", "Payment due", "Please pay {{unpaidAmount}}"),
];

const ANALYTICS: CommunicationAnalytics = {
  sent: 5,
  failed: 3,
  channels: [
    { channel: "push", sent: 1, failed: 0 },
    { channel: "whatsapp", sent: 4, failed: 3 },
    { channel: "sms", sent: 0, failed: 0 },
  ],
};

describe("filterTemplates", () => {
  it("returns everything with no filters", () => {
    expect(filterTemplates(TEMPLATES, EMPTY_TEMPLATE_FILTERS)).toHaveLength(3);
  });

  it("searches the name and the message, ignoring case and outer spaces", () => {
    expect(filterTemplates(TEMPLATES, { ...EMPTY_TEMPLATE_FILTERS, query: "  WELCOME " }).map((item) => item.id)).toEqual(["1"]);
    expect(filterTemplates(TEMPLATES, { ...EMPTY_TEMPLATE_FILTERS, query: "unpaidamount" }).map((item) => item.id)).toEqual(["3"]);
  });

  it("narrows by channel and status together", () => {
    expect(filterTemplates(TEMPLATES, { query: "", channel: "whatsapp", status: "all" })).toHaveLength(2);
    expect(filterTemplates(TEMPLATES, { query: "", channel: "all", status: "inactive" }).map((item) => item.id)).toEqual(["2"]);
    expect(filterTemplates(TEMPLATES, { query: "", channel: "sms", status: "active" })).toEqual([]);
  });

  it("knows when a filter is on", () => {
    expect(isFiltering(EMPTY_TEMPLATE_FILTERS)).toBe(false);
    expect(isFiltering({ ...EMPTY_TEMPLATE_FILTERS, query: "  " })).toBe(false);
    expect(isFiltering({ ...EMPTY_TEMPLATE_FILTERS, status: "active" })).toBe(true);
  });

  it("counts active templates", () => {
    expect(activeTemplateCount(TEMPLATES)).toBe(2);
  });
});

describe("formatDeliveryRate", () => {
  it("shows a dash when nothing was sent or failed", () => {
    expect(formatDeliveryRate(0, 0)).toBe("—");
  });

  it("shows whole and decimal rates", () => {
    expect(formatDeliveryRate(0, 3)).toBe("0%");
    expect(formatDeliveryRate(3, 1)).toBe("75%");
    expect(formatDeliveryRate(1, 2)).toBe("33.3%");
    expect(formatDeliveryRate(5, 0)).toBe("100%");
  });

  it("never reads a partial failure as 100%", () => {
    expect(formatDeliveryRate(999, 1)).toBe("99.9%");
    expect(formatDeliveryRate(9999, 1)).toBe("99.9%");
  });
});

describe("delivery summary", () => {
  it("orders channels and defaults a missing channel to zero sent", () => {
    expect(orderedChannelRows(ANALYTICS.channels).map((row) => row.channel)).toEqual(["whatsapp", "sms", "push"]);
    expect(channelSent(ANALYTICS, "whatsapp")).toBe(4);
    expect(channelSent({ sent: 0, failed: 0, channels: [] }, "sms")).toBe(0);
    expect(channelSent(undefined, "sms")).toBeNull();
  });

  it("uses the server totals for all channels", () => {
    const summary = deliverySummary(ANALYTICS, "all");
    expect(summary.sent).toBe(5);
    expect(summary.failed).toBe(3);
    expect(summary.rows).toHaveLength(3);
  });

  it("narrows totals to one channel", () => {
    const summary = deliverySummary(ANALYTICS, "whatsapp");
    expect(summary).toEqual({ sent: 4, failed: 3, rows: [{ channel: "whatsapp", sent: 4, failed: 3 }] });
  });
});

describe("copy", () => {
  it("pluralizes failed messages and template counts", () => {
    expect(failedMessagesLabel(1)).toBe("1 failed message");
    expect(failedMessagesLabel(3)).toBe("3 failed messages");
    expect(templateCountLabel(2, 2)).toBe("2 templates");
    expect(templateCountLabel(1, 1)).toBe("1 template");
    expect(templateCountLabel(1, 3)).toBe("1 of 3 templates");
  });
});
