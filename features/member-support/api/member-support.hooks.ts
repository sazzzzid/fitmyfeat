"use client";

import { useQuery } from "@tanstack/react-query";
import { supportAnnouncementsQuery, supportFeedbackQuery, supportTicketQuery, supportTicketsQuery, trainerMessagesQuery } from "@/features/member-support/api/member-support.queries";

export function useSupportFeedback(enabled: boolean) {
  return useQuery({ ...supportFeedbackQuery(), enabled });
}

export function useTrainerMessages(enabled: boolean) {
  return useQuery({ ...trainerMessagesQuery(), enabled });
}

export function useSupportAnnouncements(enabled: boolean) {
  return useQuery({ ...supportAnnouncementsQuery(), enabled });
}

export function useSupportTickets(status: string, kind: string, enabled: boolean) {
  return useQuery({ ...supportTicketsQuery(status, kind), enabled });
}

export function useSupportTicket(id: string) {
  return useQuery(supportTicketQuery(id));
}
