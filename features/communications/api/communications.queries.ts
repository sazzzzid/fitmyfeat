import { queryOptions } from "@tanstack/react-query";
import { getAutomations, getCommunicationAnalytics, getGymMessages, getMessageTemplates } from "@/features/communications/api/communications.fetchers";
import { communicationKeys } from "@/features/communications/api/communications.keys";

export function messageTemplatesQuery() {
  return queryOptions({
    queryKey: communicationKeys.messageTemplates,
    queryFn: getMessageTemplates,
  });
}

export function communicationAnalyticsQuery(from: string, to: string) {
  return queryOptions({
    queryKey: communicationKeys.communicationAnalytics(from, to),
    queryFn: () => getCommunicationAnalytics(from, to),
  });
}

export function automationsQuery() {
  return queryOptions({
    queryKey: communicationKeys.gymAutomations,
    queryFn: getAutomations,
  });
}

export function gymMessagesQuery(from: string, to: string) {
  return queryOptions({
    queryKey: communicationKeys.gymMessagesRange(from, to),
    queryFn: () => getGymMessages(from, to),
  });
}
