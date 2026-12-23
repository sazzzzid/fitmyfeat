import { apiClient } from "@/lib/api/client";
import type {
  Announcement,
  CustomerFeedback,
  OnboardingStep,
  PlatformNotification,
  ReleaseNote,
  SupportArticle,
  SupportHistoryEntry,
  SupportTicket,
  TicketPatchStatus,
  TicketPriority,
} from "@/features/platform-support/types/support";

export async function getTickets(filters: { status?: string; priority?: string; gymId?: string }): Promise<{ tickets: SupportTicket[] }> {
  const response = await apiClient.get<{ tickets: SupportTicket[] }>("/support/tickets", { params: filters });
  return response.data;
}

export async function createTicket(body: {
  gymId: string;
  subject: string;
  body: string;
  priority?: TicketPriority;
}): Promise<SupportTicket> {
  const response = await apiClient.post<SupportTicket>("/support/tickets", body);
  return response.data;
}

export async function getTicket(id: string): Promise<SupportTicket> {
  const response = await apiClient.get<SupportTicket>(`/support/tickets/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateTicket(
  id: string,
  body: { priority?: TicketPriority; status?: TicketPatchStatus },
): Promise<SupportTicket> {
  const response = await apiClient.patch<SupportTicket>(`/support/tickets/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function assignTicket(id: string, assigneeUserId: string): Promise<SupportTicket> {
  const response = await apiClient.post<SupportTicket>(`/support/tickets/${encodeURIComponent(id)}/assign`, { assigneeUserId });
  return response.data;
}

export async function addTicketNote(id: string, body: string): Promise<void> {
  await apiClient.post(`/support/tickets/${encodeURIComponent(id)}/notes`, { body });
}

export async function getSupportHistory(gymId: string): Promise<{ entries: SupportHistoryEntry[] }> {
  const response = await apiClient.get<{ entries: SupportHistoryEntry[] }>(`/support/organizations/${encodeURIComponent(gymId)}/history`);
  return response.data;
}

export async function getOnboarding(gymId: string): Promise<{ steps: OnboardingStep[] }> {
  const response = await apiClient.get<{ steps: OnboardingStep[] }>(`/support/organizations/${encodeURIComponent(gymId)}/onboarding`);
  return response.data;
}

export async function saveOnboarding(
  gymId: string,
  body: { step: OnboardingStep["step"]; status: OnboardingStep["status"] },
): Promise<{ steps: OnboardingStep[] }> {
  const response = await apiClient.put<{ steps: OnboardingStep[] }>(
    `/support/organizations/${encodeURIComponent(gymId)}/onboarding`,
    body,
  );
  return response.data;
}

export async function getAnnouncements(): Promise<{ announcements: Announcement[] }> {
  const response = await apiClient.get<{ announcements: Announcement[] }>("/support/announcements");
  return response.data;
}

export async function createAnnouncement(body: { title: string; body: string }): Promise<Announcement> {
  const response = await apiClient.post<Announcement>("/support/announcements", body);
  return response.data;
}

export async function publishAnnouncement(id: string): Promise<Announcement> {
  const response = await apiClient.post<Announcement>(`/support/announcements/${encodeURIComponent(id)}/publish`);
  return response.data;
}

export async function getNotifications(): Promise<{ notifications: PlatformNotification[] }> {
  const response = await apiClient.get<{ notifications: PlatformNotification[] }>("/support/notifications");
  return response.data;
}

export async function createNotification(body: { title: string; body: string }): Promise<PlatformNotification> {
  const response = await apiClient.post<PlatformNotification>("/support/notifications", body);
  return response.data;
}

export async function getReleaseNotes(): Promise<{ releaseNotes: ReleaseNote[] }> {
  const response = await apiClient.get<{ releaseNotes: ReleaseNote[] }>("/support/release-notes");
  return response.data;
}

export async function createReleaseNote(body: { version: string; title: string; body: string }): Promise<ReleaseNote> {
  const response = await apiClient.post<ReleaseNote>("/support/release-notes", body);
  return response.data;
}

export async function publishReleaseNote(id: string): Promise<ReleaseNote> {
  const response = await apiClient.post<ReleaseNote>(`/support/release-notes/${encodeURIComponent(id)}/publish`);
  return response.data;
}

export async function getArticles(): Promise<{ articles: SupportArticle[] }> {
  const response = await apiClient.get<{ articles: SupportArticle[] }>("/support/articles");
  return response.data;
}

export async function createArticle(body: { code: string; title: string; body: string }): Promise<SupportArticle> {
  const response = await apiClient.post<SupportArticle>("/support/articles", body);
  return response.data;
}

export async function updateArticle(
  code: string,
  body: { title?: string; body?: string; status?: "draft" | "published" },
): Promise<SupportArticle> {
  const response = await apiClient.patch<SupportArticle>(`/support/articles/${encodeURIComponent(code)}`, body);
  return response.data;
}

export async function getFeedback(): Promise<{ feedback: CustomerFeedback[] }> {
  const response = await apiClient.get<{ feedback: CustomerFeedback[] }>("/support/feedback");
  return response.data;
}

export async function createFeedback(body: { gymId: string; rating: number; comment: string }): Promise<CustomerFeedback> {
  const response = await apiClient.post<CustomerFeedback>("/support/feedback", body);
  return response.data;
}

export async function updateFeedback(id: string, status: "reviewed" | "archived"): Promise<CustomerFeedback> {
  const response = await apiClient.patch<CustomerFeedback>(`/support/feedback/${encodeURIComponent(id)}`, { status });
  return response.data;
}
