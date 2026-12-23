import type { SupportArticle, SupportTicket, TicketPatchStatus, TicketPriority } from "@/features/platform-support/types/support";

export const SUPPORT_INVALID = "Support values are not valid";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const PATCH_STATUSES = ["open", "waiting", "resolved", "closed"] as const;

export function ticketFilters(values: { status: string; priority: string; gymId: string }): {
  status?: string;
  priority?: string;
  gymId?: string;
} {
  return {
    ...(values.status !== "all" ? { status: values.status } : {}),
    ...(values.priority !== "all" ? { priority: values.priority } : {}),
    ...(values.gymId !== "all" ? { gymId: values.gymId } : {}),
  };
}

export function ticketCreate(values: { gymId: string; subject: string; body: string; priority: string }):
  | { gymId: string; subject: string; body: string; priority?: TicketPriority }
  | { error: string } {
  if (!UUID.test(values.gymId) || !isText(values.subject, 120) || !isText(values.body, 2000)) {
    return { error: SUPPORT_INVALID };
  }
  if (!isPriority(values.priority)) {
    return { error: SUPPORT_INVALID };
  }
  return {
    gymId: values.gymId,
    subject: values.subject,
    body: values.body,
    ...(values.priority === "normal" ? {} : { priority: values.priority }),
  };
}

export function ticketPatch(
  ticket: Pick<SupportTicket, "priority" | "status">,
  values: { priority: string; status: string },
): { priority?: TicketPriority; status?: TicketPatchStatus } | { error: string } {
  const patch: { priority?: TicketPriority; status?: TicketPatchStatus } = {};
  if (values.priority !== ticket.priority) {
    if (!isPriority(values.priority)) {
      return { error: SUPPORT_INVALID };
    }
    patch.priority = values.priority;
  }
  if (values.status !== "keep" && values.status !== ticket.status) {
    const status = PATCH_STATUSES.find((item) => item === values.status);
    if (!status) {
      return { error: SUPPORT_INVALID };
    }
    patch.status = status;
  }
  return Object.keys(patch).length > 0 ? patch : { error: "No changes to save." };
}

export function noteBody(body: string): { body: string } | { error: string } {
  return isText(body, 1000) ? { body } : { error: SUPPORT_INVALID };
}

export function assigneeId(value: string): { assigneeUserId: string } | { error: string } {
  return UUID.test(value) ? { assigneeUserId: value } : { error: SUPPORT_INVALID };
}

export function contentBody(values: { title: string; body: string }, bodyMax: number): { title: string; body: string } | { error: string } {
  if (!isText(values.title, 120) || !isText(values.body, bodyMax)) {
    return { error: SUPPORT_INVALID };
  }
  return { title: values.title, body: values.body };
}

export function releaseBody(values: { version: string; title: string; body: string }):
  | { version: string; title: string; body: string }
  | { error: string } {
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(values.version)) {
    return { error: SUPPORT_INVALID };
  }
  const content = contentBody(values, 4000);
  return "error" in content ? content : { version: values.version, ...content };
}

export function articleCreate(values: { code: string; title: string; body: string }):
  | { code: string; title: string; body: string }
  | { error: string } {
  if (!/^[a-z0-9-]{1,40}$/.test(values.code)) {
    return { error: SUPPORT_INVALID };
  }
  const content = contentBody(values, 8000);
  return "error" in content ? content : { code: values.code, ...content };
}

export function articlePatch(
  article: Pick<SupportArticle, "title" | "body" | "status">,
  values: { title: string; body: string; status: string },
): { title?: string; body?: string; status?: "draft" | "published" } | { error: string } {
  const patch: { title?: string; body?: string; status?: "draft" | "published" } = {};
  if (values.title !== article.title) {
    if (!isText(values.title, 120)) {
      return { error: SUPPORT_INVALID };
    }
    patch.title = values.title;
  }
  if (values.body !== article.body) {
    if (!isText(values.body, 8000)) {
      return { error: SUPPORT_INVALID };
    }
    patch.body = values.body;
  }
  if (values.status !== article.status) {
    if (values.status !== "draft" && values.status !== "published") {
      return { error: SUPPORT_INVALID };
    }
    patch.status = values.status;
  }
  return Object.keys(patch).length > 0 ? patch : { error: "No changes to save." };
}

export function feedbackCreate(values: { gymId: string; rating: string; comment: string }):
  | { gymId: string; rating: number; comment: string }
  | { error: string } {
  if (!UUID.test(values.gymId) || !/^[1-5]$/.test(values.rating) || !isText(values.comment, 1000)) {
    return { error: SUPPORT_INVALID };
  }
  return { gymId: values.gymId, rating: Number(values.rating), comment: values.comment };
}

export function feedbackActions(status: "new" | "reviewed" | "archived"): Array<"reviewed" | "archived"> {
  if (status === "new") {
    return ["reviewed", "archived"];
  }
  if (status === "reviewed") {
    return ["archived"];
  }
  return [];
}

function isPriority(value: string): value is TicketPriority {
  return PRIORITIES.some((priority) => priority === value);
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}
