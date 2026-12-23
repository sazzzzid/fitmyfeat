import { queryOptions } from "@tanstack/react-query";
import { getSupportAnnouncements, getSupportFeedback, getSupportTicket, getSupportTickets, getTrainerMessages } from "@/features/member-support/api/member-support.fetchers";
import { memberSupportKeys } from "@/features/member-support/api/member-support.keys";

export function supportFeedbackQuery() {
  return queryOptions({
    queryKey: memberSupportKeys.memberSupportFeedback,
    queryFn: getSupportFeedback,
  });
}

export function trainerMessagesQuery() {
  return queryOptions({
    queryKey: memberSupportKeys.memberSupportMessages,
    queryFn: getTrainerMessages,
  });
}

export function supportAnnouncementsQuery() {
  return queryOptions({
    queryKey: memberSupportKeys.memberSupportAnnouncements,
    queryFn: getSupportAnnouncements,
  });
}

export function supportTicketsQuery(status: string, kind: string) {
  return queryOptions({
    queryKey: memberSupportKeys.memberSupportTickets(status, kind),
    queryFn: () => getSupportTickets({
      ...(status === "open" || status === "in_progress" || status === "resolved" || status === "closed" ? { status } : {}),
      ...(kind === "complaint" || kind === "request" ? { kind } : {}),
    }),
  });
}

export function supportTicketQuery(id: string) {
  return queryOptions({
    queryKey: memberSupportKeys.memberSupportTicket(id),
    queryFn: () => getSupportTicket(id),
  });
}
