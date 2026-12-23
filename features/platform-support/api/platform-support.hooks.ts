"use client";

import { useQuery } from "@tanstack/react-query";
import { supportAnnouncementsQuery, supportArticlesQuery, supportFeedbackQuery, supportHistoryQuery, supportNotificationsQuery, supportOnboardingQuery, supportReleaseNotesQuery, supportTicketQuery, supportTicketsQuery } from "@/features/platform-support/api/platform-support.queries";

export function useSupportArticles() {
  return useQuery(supportArticlesQuery());
}

export function useSupportFeedback() {
  return useQuery(supportFeedbackQuery());
}

export function useSupportHistory(gymId: string) {
  return useQuery(supportHistoryQuery(gymId));
}

export function useSupportOnboarding(gymId: string, enabled: boolean) {
  return useQuery({ ...supportOnboardingQuery(gymId), enabled });
}

export function useSupportAnnouncements() {
  return useQuery(supportAnnouncementsQuery());
}

export function useSupportNotifications() {
  return useQuery(supportNotificationsQuery());
}

export function useSupportReleaseNotes() {
  return useQuery(supportReleaseNotesQuery());
}

export function useSupportTickets(status: string, priority: string, selectedGym: string, filters: { status?: string; priority?: string; gymId?: string }) {
  return useQuery(supportTicketsQuery(status, priority, selectedGym, filters));
}

export function useSupportTicket(id: string) {
  return useQuery(supportTicketQuery(id));
}
