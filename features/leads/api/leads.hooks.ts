"use client";

import { useQuery } from "@tanstack/react-query";
import { leadConversionQuery, leadHistoryQuery, leadQuery, leadsQuery } from "@/features/leads/api/leads.queries";
import type { LeadSource, LeadStage } from "@/features/leads/types/lead";

export function useLeads(stage: "" | LeadStage, source: "" | LeadSource) {
  return useQuery(leadsQuery(stage, source));
}

export function useLeadConversion() {
  return useQuery(leadConversionQuery());
}

export function useLead(leadId: string) {
  return useQuery(leadQuery(leadId));
}

export function useLeadHistory(leadId: string) {
  return useQuery(leadHistoryQuery(leadId));
}
