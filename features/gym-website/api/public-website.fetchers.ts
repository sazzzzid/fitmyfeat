import { publicApiClient } from "@/lib/api/client";
import type { LeadDetail } from "@/features/leads";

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
