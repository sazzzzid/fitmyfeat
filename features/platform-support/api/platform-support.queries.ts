import { queryOptions } from "@tanstack/react-query";
import { platformSupportKeys } from "@/features/platform-support/api/platform-support.keys";
import { getAnnouncements, getArticles, getFeedback, getNotifications, getOnboarding, getReleaseNotes, getSupportHistory, getTicket, getTickets } from "@/features/platform-support/api/support.fetchers";

export function supportArticlesQuery() {
  return queryOptions({
    queryKey: platformSupportKeys.supportArticles,
    queryFn: getArticles,
  });
}

export function supportFeedbackQuery() {
  return queryOptions({
    queryKey: platformSupportKeys.supportFeedback,
    queryFn: getFeedback,
  });
}

export function supportHistoryQuery(gymId: string) {
  return queryOptions({
    queryKey: platformSupportKeys.supportHistory(gymId),
    queryFn: () => getSupportHistory(gymId),
  });
}

export function supportOnboardingQuery(gymId: string) {
  return queryOptions({
    queryKey: platformSupportKeys.supportOnboarding(gymId),
    queryFn: () => getOnboarding(gymId),
  });
}

export function supportAnnouncementsQuery() {
  return queryOptions({
    queryKey: platformSupportKeys.supportAnnouncements,
    queryFn: getAnnouncements,
  });
}

export function supportNotificationsQuery() {
  return queryOptions({
    queryKey: platformSupportKeys.supportNotifications,
    queryFn: getNotifications,
  });
}

export function supportReleaseNotesQuery() {
  return queryOptions({
    queryKey: platformSupportKeys.supportReleases,
    queryFn: getReleaseNotes,
  });
}

export function supportTicketsQuery(status: string, priority: string, selectedGym: string, filters: { status?: string; priority?: string; gymId?: string }) {
  return queryOptions({
    queryKey: platformSupportKeys.supportTickets(status, priority, selectedGym),
    queryFn: () => getTickets(filters),
  });
}

export function supportTicketQuery(id: string) {
  return queryOptions({
    queryKey: platformSupportKeys.supportTicket(id),
    queryFn: () => getTicket(id),
  });
}
