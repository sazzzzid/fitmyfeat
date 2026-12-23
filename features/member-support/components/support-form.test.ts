import { describe, expect, it } from "vitest";
import { SUPPORT_INVALID, ticketClosed, ticketCreate, ticketPatch } from "@/features/member-support/components/support-form";

const memberId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("member support forms", () => {
  it("omits the default priority and refuses a resolved status on the update route", () => {
    expect(ticketCreate({ memberId, kind: "complaint", subject: "Door", body: "The door sticks", priority: "normal" })).toEqual({
      memberId,
      kind: "complaint",
      subject: "Door",
      body: "The door sticks",
    });
    expect(ticketPatch({ status: "open", priority: "normal" }, { status: "resolved", priority: "normal" })).toEqual({ error: SUPPORT_INVALID });
  });

  it("treats resolved and closed tickets as closed", () => {
    expect(ticketClosed("resolved")).toBe(true);
    expect(ticketClosed("closed")).toBe(true);
    expect(ticketClosed("in_progress")).toBe(false);
  });
});
