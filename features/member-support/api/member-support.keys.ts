import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const memberSupportKeys = {
  memberSupportTickets: (status = "", kind = "") => [...queryKeyRoots.memberSupport, "tickets", status, kind] as const,
  memberSupportTicket: (id: string) => [...queryKeyRoots.memberSupport, "ticket", id] as const,
  memberSupportFeedback: [...queryKeyRoots.memberSupport, "feedback"] as const,
  memberSupportMessages: [...queryKeyRoots.memberSupport, "trainer-messages"] as const,
  memberSupportAnnouncements: [...queryKeyRoots.memberSupport, "announcements"] as const,
};
