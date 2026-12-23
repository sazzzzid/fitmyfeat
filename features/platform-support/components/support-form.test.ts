import { describe, expect, it } from "vitest";
import {
  articlePatch,
  feedbackActions,
  feedbackCreate,
  ticketCreate,
  ticketFilters,
  ticketPatch,
} from "@/features/platform-support/components/support-form";
import type { SupportTicket } from "@/features/platform-support/types/support";

const GYM = "11111111-1111-4111-8111-111111111111";

function ticket(status: SupportTicket["status"]): Pick<SupportTicket, "priority" | "status"> {
  return { priority: "normal", status };
}

describe("support forms", () => {
  it("sends only the ticket filters that are set and omits the default priority", () => {
    expect(ticketFilters({ status: "open", priority: "all", gymId: "all" })).toEqual({ status: "open" });
    expect(ticketCreate({ gymId: GYM, subject: "Door reader", body: "The reader is offline", priority: "normal" })).toEqual({
      gymId: GYM,
      subject: "Door reader",
      body: "The reader is offline",
    });
  });

  it("does not send assigned as a status and keeps an assigned ticket unchanged until a real status is chosen", () => {
    expect(ticketPatch(ticket("assigned"), { priority: "high", status: "keep" })).toEqual({ priority: "high" });
    expect(ticketPatch(ticket("open"), { priority: "normal", status: "assigned" })).toEqual({
      error: "Support values are not valid",
    });
    expect(ticketPatch(ticket("open"), { priority: "normal", status: "keep" })).toEqual({ error: "No changes to save." });
  });

  it("patches only changed article fields and does not move feedback backward", () => {
    expect(articlePatch({ title: "Door", body: "How to pair", status: "draft" }, { title: "Door reader", body: "How to pair", status: "draft" })).toEqual({
      title: "Door reader",
    });
    expect(feedbackCreate({ gymId: GYM, rating: "4", comment: "Helpful" })).toEqual({
      gymId: GYM,
      rating: 4,
      comment: "Helpful",
    });
    expect(feedbackActions("new")).toEqual(["reviewed", "archived"]);
    expect(feedbackActions("reviewed")).toEqual(["archived"]);
    expect(feedbackActions("archived")).toEqual([]);
  });
});
