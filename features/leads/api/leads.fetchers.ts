import { apiClient, publicApiClient } from "@/lib/api/client";
import type {
  LeadConversionReport,
  LeadDetail,
  LeadHistoryEvent,
  LeadSource,
  LeadStage,
  LeadSummary,
  LeadTrial,
  TrialStatus,
} from "@/features/leads/types/lead";

export async function getLeads(filters: { stage?: LeadStage; source?: LeadSource }): Promise<{ leads: LeadSummary[] }> {
  const params: { stage?: LeadStage; source?: LeadSource } = {};
  if (filters.stage) {
    params.stage = filters.stage;
  }
  if (filters.source) {
    params.source = filters.source;
  }
  const response = await apiClient.get<{ leads: LeadSummary[] }>("/leads", { params });
  return response.data;
}

export async function createLead(body: {
  fullName: string;
  contact: string;
  source: LeadSource;
  note?: string;
}): Promise<LeadDetail> {
  const response = await apiClient.post<LeadDetail>("/leads", body);
  return response.data;
}

/** Public. Sent without the session cookie. */
export async function submitWebsiteEnquiry(body: {
  subdomain: string;
  fullName: string;
  contact: string;
  note?: string;
}): Promise<LeadDetail> {
  const response = await publicApiClient.post<LeadDetail>("/website-enquiries", body);
  return response.data;
}

/** Public. Sent without the session cookie. */
export async function submitWebsiteTrial(body: {
  subdomain: string;
  fullName: string;
  contact: string;
  trialOn: string;
  note?: string;
}): Promise<{ id: string; trialOn: string; status: "scheduled" }> {
  const response = await publicApiClient.post<{ id: string; trialOn: string; status: "scheduled" }>("/website-trials", body);
  return response.data;
}

export async function getLead(id: string): Promise<LeadDetail> {
  const response = await apiClient.get<LeadDetail>(`/leads/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateLead(
  id: string,
  body: {
    fullName?: string;
    contact?: string;
    stage?: LeadStage;
    lostReason?: string | null;
    memberId?: string | null;
  },
): Promise<LeadDetail> {
  const response = await apiClient.patch<LeadDetail>(`/leads/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function assignLead(id: string, staffId: string | null): Promise<LeadDetail> {
  const response = await apiClient.put<LeadDetail>(`/leads/${encodeURIComponent(id)}/assignee`, { staffId });
  return response.data;
}

export async function addLeadNote(id: string, body: string): Promise<{ id: string; body: string; createdAt: string }> {
  const response = await apiClient.post<{ id: string; body: string; createdAt: string }>(
    `/leads/${encodeURIComponent(id)}/notes`,
    { body },
  );
  return response.data;
}

export async function addLeadFollowUp(
  id: string,
  body: { dueOn: string; note: string },
): Promise<{ id: string; dueOn: string; note: string; status: "pending" }> {
  const response = await apiClient.post<{ id: string; dueOn: string; note: string; status: "pending" }>(
    `/leads/${encodeURIComponent(id)}/follow-ups`,
    body,
  );
  return response.data;
}

export async function completeLeadFollowUp(id: string): Promise<{ id: string; status: "done" }> {
  const response = await apiClient.post<{ id: string; status: "done" }>(`/lead-follow-ups/${encodeURIComponent(id)}/complete`);
  return response.data;
}

export async function addLeadTrial(
  id: string,
  body: { trialOn: string; note?: string },
): Promise<LeadTrial> {
  const response = await apiClient.post<LeadTrial>(`/leads/${encodeURIComponent(id)}/trials`, body);
  return response.data;
}

export async function updateLeadTrial(
  id: string,
  body: { status: TrialStatus; note?: string | null },
): Promise<LeadTrial> {
  const response = await apiClient.patch<LeadTrial>(`/lead-trials/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getLeadHistory(id: string): Promise<{ events: LeadHistoryEvent[] }> {
  const response = await apiClient.get<{ events: LeadHistoryEvent[] }>(`/leads/${encodeURIComponent(id)}/history`);
  return response.data;
}

export async function getLeadConversion(): Promise<LeadConversionReport> {
  const response = await apiClient.get<LeadConversionReport>("/leads/reports/conversion");
  return response.data;
}
