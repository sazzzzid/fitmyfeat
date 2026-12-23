export type MarketingChannel = "whatsapp" | "sms" | "email";

export interface MarketingSettings {
  channels: { whatsapp: boolean; sms: boolean; email: boolean };
  referral: { enabled: boolean; rewardPoints: number };
  renewals: { enabled: boolean; daysBefore: number; channel: MarketingChannel; body: string | null };
  birthdays: { enabled: boolean; channel: MarketingChannel; body: string | null };
}

export interface MarketingOffer {
  id: string;
  name: string;
  description: string | null;
  percentOff: number;
  startsOn: string | null;
  endsOn: string | null;
  active: boolean;
}

export interface MarketingCoupon {
  id: string;
  code: string;
  percentOff: number;
  maxUses: number | null;
  active: boolean;
  used: number;
}

export interface MarketingCampaign {
  id: string;
  kind: "lead" | "member" | "renewal" | "birthday";
  name: string;
  channel: MarketingChannel;
  recipientCount: number;
  delivery: "recorded";
  sent: false;
  createdAt: string;
}

export interface LoyaltyAccount {
  memberId: string;
  fullName: string;
  points: number;
}

export interface MarketingChallenge {
  id: string;
  name: string;
  goal: string;
  startsOn: string;
  endsOn: string;
  active: boolean;
}

export interface MarketingReward {
  id: string;
  name: string;
  pointsCost: number;
  active: boolean;
}
