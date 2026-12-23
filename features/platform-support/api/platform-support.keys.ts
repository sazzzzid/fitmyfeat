import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const platformSupportKeys = {
  supportTickets: (status: string, priority: string, gymId: string) =>
    [...queryKeyRoots.support, "tickets", status, priority, gymId] as const,
  supportTicket: (id: string) => [...queryKeyRoots.support, "ticket", id] as const,
  supportHistory: (gymId: string) => [...queryKeyRoots.support, "history", gymId] as const,
  supportOnboarding: (gymId: string) => [...queryKeyRoots.support, "onboarding", gymId] as const,
  supportAnnouncements: [...queryKeyRoots.support, "announcements"] as const,
  supportNotifications: [...queryKeyRoots.support, "notifications"] as const,
  supportReleases: [...queryKeyRoots.support, "release-notes"] as const,
  supportArticles: [...queryKeyRoots.support, "articles"] as const,
  supportFeedback: [...queryKeyRoots.support, "feedback"] as const,
};
