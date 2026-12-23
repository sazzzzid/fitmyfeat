import type { SupportAnnouncement, SupportTicket, TicketKind, TicketPriority } from "@/features/member-support/types/member-support";

export const SUPPORT_INVALID = "Support values are not valid";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const KINDS = ["complaint", "request"] as const;
const PRIORITIES = ["low", "normal", "high"] as const;
const UPDATES = ["in_progress", "closed"] as const;

export function ticketCreate(input: { memberId: string; kind: string; subject: string; body: string; priority: string }) {
  const subject = text(input.subject, 80);
  const body = text(input.body, 1000);
  if (!UUID.test(input.memberId) || !isKind(input.kind) || !subject || !body || !isPriority(input.priority)) {
    return { error: SUPPORT_INVALID };
  }
  return {
    memberId: input.memberId,
    kind: input.kind,
    subject,
    body,
    ...(input.priority === "normal" ? {} : { priority: input.priority }),
  };
}

export function ticketPatch(
  current: Pick<SupportTicket, "status" | "priority">,
  draft: { status: string; priority: string },
) {
  const body: { status?: "in_progress" | "closed"; priority?: TicketPriority } = {};
  if (draft.status !== current.status) {
    if (!isUpdate(draft.status)) return { error: SUPPORT_INVALID };
    body.status = draft.status;
  }
  if (draft.priority !== current.priority) {
    if (!isPriority(draft.priority)) return { error: SUPPORT_INVALID };
    body.priority = draft.priority;
  }
  return Object.keys(body).length > 0 ? body : { error: SUPPORT_INVALID };
}

export function resolutionBody(value: string): { resolution: string } | { error: string } {
  const resolution = text(value, 500);
  return resolution ? { resolution } : { error: SUPPORT_INVALID };
}

export function noteBody(value: string): { body: string } | { error: string } {
  const body = text(value, 500);
  return body ? { body } : { error: SUPPORT_INVALID };
}

export function feedbackBody(input: { memberId: string; rating: string; body: string }) {
  const body = text(input.body, 500);
  const rating = integer(input.rating, 1, 5);
  if (!UUID.test(input.memberId) || rating === null || !body) return { error: SUPPORT_INVALID };
  return { memberId: input.memberId, rating, body };
}

export function trainerMessageBody(input: { staffId: string; body: string }) {
  const body = text(input.body, 500);
  if (!UUID.test(input.staffId) || !body) return { error: SUPPORT_INVALID };
  return { staffId: input.staffId, body };
}

export function announcementCreate(input: { title: string; body: string; published: boolean }) {
  const title = text(input.title, 80);
  const body = text(input.body, 500);
  if (!title || !body) return { error: SUPPORT_INVALID };
  return { title, body, ...(input.published ? { published: true } : {}) };
}

export function announcementPatch(current: SupportAnnouncement, draft: { title: string; body: string; published: boolean }) {
  const body: { title?: string; body?: string; published?: boolean } = {};
  if (draft.title !== current.title) {
    const title = text(draft.title, 80);
    if (!title) return { error: SUPPORT_INVALID };
    body.title = title;
  }
  if (draft.body !== current.body) {
    const copy = text(draft.body, 500);
    if (!copy) return { error: SUPPORT_INVALID };
    body.body = copy;
  }
  if (draft.published !== current.published) body.published = draft.published;
  return Object.keys(body).length > 0 ? body : { error: SUPPORT_INVALID };
}

export function ticketClosed(status: string): boolean {
  return status === "resolved" || status === "closed";
}

function text(value: string, max: number): string | null {
  return value.length >= 1 && value.length <= max && /[^\s]/.test(value) ? value : null;
}

function integer(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

function isKind(value: string): value is TicketKind {
  return (KINDS as readonly string[]).includes(value);
}

function isPriority(value: string): value is TicketPriority {
  return (PRIORITIES as readonly string[]).includes(value);
}

function isUpdate(value: string): value is "in_progress" | "closed" {
  return (UPDATES as readonly string[]).includes(value);
}
