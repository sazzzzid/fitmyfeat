import { queryOptions } from "@tanstack/react-query";
import { getLead, getLeadConversion, getLeadHistory, getLeads } from "@/features/leads/api/leads.fetchers";
import { leadKeys } from "@/features/leads/api/leads.keys";
import type { LeadSource, LeadStage } from "@/features/leads/types/lead";

export function leadsQuery(stage: "" | LeadStage, source: "" | LeadSource) {
  return queryOptions({
    queryKey: leadKeys.leadsList(stage, source),
    queryFn: () => getLeads({ stage: stage || undefined, source: source || undefined }),
  });
}

export function leadConversionQuery() {
  return queryOptions({
    queryKey: leadKeys.leadReport,
    queryFn: getLeadConversion,
  });
}

export function leadQuery(leadId: string) {
  return queryOptions({
    queryKey: leadKeys.lead(leadId),
    queryFn: () => getLead(leadId),
  });
}

export function leadHistoryQuery(leadId: string) {
  return queryOptions({
    queryKey: leadKeys.leadHistory(leadId),
    queryFn: () => getLeadHistory(leadId),
  });
}
