export type TicketKind = "complaint" | "request";
export type TicketPriority = "low" | "normal" | "high";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export interface SupportTicket {
  id: string;
  memberId: string;
  fullName: string;
  kind: TicketKind;
  subject: string;
  body: string;
  priority: TicketPriority;
  status: TicketStatus;
  resolution: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface SupportNote {
  id: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketDetail extends SupportTicket {
  notes: SupportNote[];
}

export interface SupportFeedback {
  id: string;
  memberId: string;
  fullName: string;
  rating: number;
  body: string;
  status: "new" | "reviewed";
  createdAt: string;
}

export interface TrainerMessage {
  id: string;
  staffId: string;
  fullName: string;
  body: string;
  delivery: "recorded";
  sent: false;
  createdAt: string;
}

export interface SupportAnnouncement {
  id: string;
  title: string;
  body: string;
  published: boolean;
  createdAt: string;
}
