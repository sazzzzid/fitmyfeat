import { apiClient } from "@/lib/api/client";
import type {
  LoyaltyAccount,
  MarketingCampaign,
  MarketingChallenge,
  MarketingCoupon,
  MarketingOffer,
  MarketingReward,
  MarketingSettings,
} from "@/features/marketing/types/marketing";

export async function getMarketing(): Promise<MarketingSettings> {
  const response = await apiClient.get<MarketingSettings>("/marketing");
  return response.data;
}

export async function saveMarketingChannels(body: Partial<MarketingSettings["channels"]>): Promise<MarketingSettings> {
  const response = await apiClient.put<MarketingSettings>("/marketing/channels", body);
  return response.data;
}

export async function saveMarketingReferral(body: { enabled?: boolean; rewardPoints?: number }): Promise<MarketingSettings> {
  const response = await apiClient.put<MarketingSettings>("/marketing/referral", body);
  return response.data;
}

export async function saveMarketingRenewals(body: {
  enabled?: boolean;
  daysBefore?: number;
  channel?: MarketingSettings["renewals"]["channel"];
  body?: string | null;
}): Promise<MarketingSettings> {
  const response = await apiClient.put<MarketingSettings>("/marketing/renewals", body);
  return response.data;
}

export async function saveMarketingBirthdays(body: {
  enabled?: boolean;
  channel?: MarketingSettings["birthdays"]["channel"];
  body?: string | null;
}): Promise<MarketingSettings> {
  const response = await apiClient.put<MarketingSettings>("/marketing/birthdays", body);
  return response.data;
}

export async function getOffers(): Promise<{ offers: MarketingOffer[] }> {
  const response = await apiClient.get<{ offers: MarketingOffer[] }>("/marketing/offers");
  return response.data;
}

export async function createOffer(body: {
  name: string;
  description?: string;
  percentOff: number;
  startsOn?: string;
  endsOn?: string;
  active?: boolean;
}): Promise<MarketingOffer> {
  const response = await apiClient.post<MarketingOffer>("/marketing/offers", body);
  return response.data;
}

export async function updateOffer(id: string, body: {
  name?: string;
  description?: string | null;
  percentOff?: number;
  startsOn?: string | null;
  endsOn?: string | null;
  active?: boolean;
}): Promise<MarketingOffer> {
  const response = await apiClient.patch<MarketingOffer>(`/marketing/offers/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getCoupons(): Promise<{ coupons: MarketingCoupon[] }> {
  const response = await apiClient.get<{ coupons: MarketingCoupon[] }>("/marketing/coupons");
  return response.data;
}

export async function createCoupon(body: { code: string; percentOff: number; maxUses?: number }): Promise<MarketingCoupon> {
  const response = await apiClient.post<MarketingCoupon>("/marketing/coupons", body);
  return response.data;
}

export async function redeemCoupon(id: string, memberId: string): Promise<{ couponId: string; memberId: string; used: number }> {
  const response = await apiClient.post<{ couponId: string; memberId: string; used: number }>(
    `/marketing/coupons/${encodeURIComponent(id)}/redeem`,
    { memberId },
  );
  return response.data;
}

export async function createReferral(body: { referrerId: string; referredName: string; referredContact: string }): Promise<{ id: string; referrerId: string; status: "pending" }> {
  const response = await apiClient.post<{ id: string; referrerId: string; status: "pending" }>("/marketing/referrals", body);
  return response.data;
}

export async function convertReferral(id: string): Promise<{ id: string; status: "converted"; points: number }> {
  const response = await apiClient.post<{ id: string; status: "converted"; points: number }>(`/marketing/referrals/${encodeURIComponent(id)}/convert`);
  return response.data;
}

export async function getLoyalty(): Promise<{ accounts: LoyaltyAccount[] }> {
  const response = await apiClient.get<{ accounts: LoyaltyAccount[] }>("/marketing/loyalty");
  return response.data;
}

export async function adjustPoints(memberId: string, points: number): Promise<{ memberId: string; points: number }> {
  const response = await apiClient.post<{ memberId: string; points: number }>(`/marketing/loyalty/${encodeURIComponent(memberId)}`, { points });
  return response.data;
}

export async function createLeadCampaign(body: { name: string; channel: string; body: string; audience: string }): Promise<MarketingCampaign> {
  const response = await apiClient.post<MarketingCampaign>("/marketing/campaigns/leads", body);
  return response.data;
}

export async function createMemberCampaign(body: { name: string; channel: string; body: string; audience: string }): Promise<MarketingCampaign> {
  const response = await apiClient.post<MarketingCampaign>("/marketing/campaigns/members", body);
  return response.data;
}

export async function runRenewals(): Promise<MarketingCampaign> {
  const response = await apiClient.post<MarketingCampaign>("/marketing/renewals/run");
  return response.data;
}

export async function saveBirthday(memberId: string, body: { month: number; day: number }): Promise<{ memberId: string; month: number; day: number }> {
  const response = await apiClient.put<{ memberId: string; month: number; day: number }>(`/marketing/birthdays/${encodeURIComponent(memberId)}`, body);
  return response.data;
}

export async function runBirthdays(): Promise<MarketingCampaign> {
  const response = await apiClient.post<MarketingCampaign>("/marketing/birthdays/run");
  return response.data;
}

export async function getCampaigns(): Promise<{ campaigns: MarketingCampaign[] }> {
  const response = await apiClient.get<{ campaigns: MarketingCampaign[] }>("/marketing/campaigns");
  return response.data;
}

export async function createChallenge(body: { name: string; goal: string; startsOn: string; endsOn: string }): Promise<MarketingChallenge> {
  const response = await apiClient.post<MarketingChallenge>("/marketing/challenges", body);
  return response.data;
}

export async function joinChallenge(id: string, memberId: string): Promise<{ id: string; challengeId: string; memberId: string; progress: number }> {
  const response = await apiClient.post<{ id: string; challengeId: string; memberId: string; progress: number }>(
    `/marketing/challenges/${encodeURIComponent(id)}/join`,
    { memberId },
  );
  return response.data;
}

export async function saveChallengeProgress(id: string, progress: number): Promise<{ id: string; progress: number }> {
  const response = await apiClient.patch<{ id: string; progress: number }>(`/marketing/challenge-entries/${encodeURIComponent(id)}`, { progress });
  return response.data;
}

export async function createReward(body: { name: string; pointsCost: number }): Promise<MarketingReward> {
  const response = await apiClient.post<MarketingReward>("/marketing/rewards", body);
  return response.data;
}

export async function grantReward(id: string, memberId: string): Promise<{ rewardId: string; memberId: string; points: number }> {
  const response = await apiClient.post<{ rewardId: string; memberId: string; points: number }>(
    `/marketing/rewards/${encodeURIComponent(id)}/grant`,
    { memberId },
  );
  return response.data;
}
