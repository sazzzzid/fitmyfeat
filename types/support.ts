export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketStatus = "open" | "assigned" | "waiting" | "resolved" | "closed";
export type TicketPatchStatus = "open" | "waiting" | "resolved" | "closed";

export interface TicketNote {
  id: string;
  body: string;
  createdAt: string;
  authorEmail: string;
  internal: true;
}

export interface SupportTicket {
  id: string;
  gymId: string;
  gymName: string | null;
  subject: string;
  body: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigneeEmail: string | null;
  openerEmail: string;
  createdAt: string;
  updatedAt: string;
  notes: TicketNote[];
}

export interface SupportHistoryEntry {
  id: string;
  action: string;
  actorEmail: string;
  targetType: string;
  targetId: string;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface OnboardingStep {
  step: "account" | "profile" | "subscription" | "staff" | "website";
  status: "pending" | "done";
  updatedAt: string | null;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  status: "draft" | "published";
  publishedAt: string | null;
  createdAt: string;
  actorEmail: string;
}

export interface PlatformNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  actorEmail: string;
  delivery: "recorded";
  sent: false;
}

export interface ReleaseNote {
  id: string;
  version: string;
  title: string;
  body: string;
  status: "draft" | "published";
  publishedAt: string | null;
  createdAt: string;
  actorEmail: string;
}

export interface SupportArticle {
  code: string;
  title: string;
  body: string;
  status: "draft" | "published";
  updatedAt: string;
  actorEmail: string;
}

export interface CustomerFeedback {
  id: string;
  gymId: string;
  gymName: string | null;
  rating: number;
  comment: string;
  status: "new" | "reviewed" | "archived";
  createdAt: string;
  actorEmail: string;
}
