import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const communicationKeys = {
  messageTemplates: queryKeyRoots.messageTemplates,
  /** Prefix of every analytics range. */
  communicationAnalytics: (from: string, to: string) => [...queryKeyRoots.communications, "analytics", from, to] as const,
  /** Prefix of every gym message range. */
  gymMessages: [...queryKeyRoots.gymCommunications, "messages"] as const,
  gymMessagesRange: (from: string, to: string) => [...queryKeyRoots.gymCommunications, "messages", from, to] as const,
  gymAutomations: [...queryKeyRoots.gymCommunications, "automations"] as const,
};
