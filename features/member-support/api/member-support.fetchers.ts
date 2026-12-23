import { apiClient } from "@/lib/api/client";
import type {
  SupportAnnouncement,
  SupportFeedback,
  SupportTicket,
  SupportTicketDetail,
  TicketKind,
  TicketPriority,
  TicketStatus,
  TrainerMessage,
} from "@/features/member-support/types/member-support";

export async function getSupportTickets(filters: { status?: TicketStatus; kind?: TicketKind }): Promise<{ tickets: SupportTicket[] }> {
  const params: { status?: TicketStatus; kind?: TicketKind } = {};
  if (filters.status) params.status = filters.status;
  if (filters.kind) params.kind = filters.kind;
  const response = await apiClient.get<{ tickets: SupportTicket[] }>("/member-support/tickets", { params });
  return response.data;
}

export async function createSupportTicket(body: {
  memberId: string;
  kind: TicketKind;
  subject: string;
  body: string;
  priority?: TicketPriority;
}): Promise<SupportTicket> {
  const response = await apiClient.post<SupportTicket>("/member-support/tickets", body);
  return response.data;
}

export async function getSupportTicket(id: string): Promise<SupportTicketDetail> {
  const response = await apiClient.get<SupportTicketDetail>(`/member-support/tickets/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateSupportTicket(id: string, body: { status?: "in_progress" | "closed"; priority?: TicketPriority }): Promise<SupportTicket> {
  const response = await apiClient.patch<SupportTicket>(`/member-support/tickets/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function resolveSupportTicket(id: string, resolution: string): Promise<SupportTicket> {
  const response = await apiClient.post<SupportTicket>(`/member-support/tickets/${encodeURIComponent(id)}/resolve`, { resolution });
  return response.data;
}

export async function addSupportNote(id: string, body: string): Promise<{ id: string; body: string; createdAt: string }> {
  const response = await apiClient.post<{ id: string; body: string; createdAt: string }>(`/member-support/tickets/${encodeURIComponent(id)}/notes`, { body });
  return response.data;
}

export async function getSupportFeedback(): Promise<{ feedback: SupportFeedback[] }> {
  const response = await apiClient.get<{ feedback: SupportFeedback[] }>("/member-support/feedback");
  return response.data;
}

export async function createSupportFeedback(body: { memberId: string; rating: number; body: string }): Promise<SupportFeedback> {
  const response = await apiClient.post<SupportFeedback>("/member-support/feedback", body);
  return response.data;
}

export async function reviewSupportFeedback(id: string): Promise<SupportFeedback> {
  const response = await apiClient.post<SupportFeedback>(`/member-support/feedback/${encodeURIComponent(id)}/review`);
  return response.data;
}

export async function getTrainerMessages(): Promise<{ messages: TrainerMessage[] }> {
  const response = await apiClient.get<{ messages: TrainerMessage[] }>("/member-support/trainer-messages");
  return response.data;
}

export async function createTrainerMessage(body: { staffId: string; body: string }): Promise<TrainerMessage> {
  const response = await apiClient.post<TrainerMessage>("/member-support/trainer-messages", body);
  return response.data;
}

export async function getSupportAnnouncements(): Promise<{ announcements: SupportAnnouncement[] }> {
  const response = await apiClient.get<{ announcements: SupportAnnouncement[] }>("/member-support/announcements");
  return response.data;
}

export async function createSupportAnnouncement(body: { title: string; body: string; published?: boolean }): Promise<SupportAnnouncement> {
  const response = await apiClient.post<SupportAnnouncement>("/member-support/announcements", body);
  return response.data;
}

export async function updateSupportAnnouncement(id: string, body: { title?: string; body?: string; published?: boolean }): Promise<SupportAnnouncement> {
  const response = await apiClient.patch<SupportAnnouncement>(`/member-support/announcements/${encodeURIComponent(id)}`, body);
  return response.data;
}
