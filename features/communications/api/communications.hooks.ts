"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { runReminders, sendGymMessage, updateAutomations } from "@/features/communications/api/communications.fetchers";
import { communicationKeys } from "@/features/communications/api/communications.keys";
import type { GymMessage } from "@/features/communications/types/communication";
import { automationsQuery, communicationAnalyticsQuery, gymMessagesQuery, messageTemplatesQuery } from "@/features/communications/api/communications.queries";

export function useMessageTemplates(enabled = true) {
  return useQuery({ ...messageTemplatesQuery(), enabled });
}

export function useCommunicationAnalytics(from: string, to: string, enabled: boolean) {
  return useQuery({ ...communicationAnalyticsQuery(from, to), enabled });
}

export function useAutomations() {
  return useQuery(automationsQuery());
}

export function useGymMessages(from: string, to: string, enabled: boolean) {
  return useQuery({ ...gymMessagesQuery(from, to), enabled });
}

// Mutation hooks. The order of invalidation and the screen's callback is the same as in the screens.

/** Sends one message. Awaits the message-history refresh, then calls `onSuccess`. */
export function useSendGymMessage(options: { onSuccess?: (saved: GymMessage) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendGymMessage,
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: communicationKeys.gymMessages });
      options.onSuccess?.(saved);
    },
  });
}

/** Saves the automations. Calls `onSuccess` first, then awaits the automations refresh. */
export function useUpdateAutomations(options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAutomations,
    onSuccess: async () => {
      options.onSuccess?.();
      await queryClient.invalidateQueries({ queryKey: communicationKeys.gymAutomations });
    },
  });
}

export function useRunReminders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runReminders,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: communicationKeys.gymMessages });
    },
  });
}
