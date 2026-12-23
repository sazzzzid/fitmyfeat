import type { GymWebsite } from "@/types/gym-website-host";

export interface WebsiteContent {
  headline: string | null;
  intro: string | null;
  about: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  mapsUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  enquiriesEnabled: boolean;
  trialsEnabled: boolean;
  showPlans: boolean;
  facilities: string[];
  trainerIds: string[];
  productIds: string[];
}

export interface WebsiteImage {
  id: string;
  fileName: string;
  contentType: string;
}

export interface WebsiteQuote {
  id: string;
  name: string;
  quote: string;
}

export interface WebsiteBranding {
  gymName: string | null;
  logoValue: string | null;
  primaryColor: string;
  accentColor: string;
}

export interface GymWebsiteEditor {
  domain: GymWebsite;
  branding: WebsiteBranding;
  content: WebsiteContent;
  gallery: WebsiteImage[];
  testimonials: WebsiteQuote[];
}

export interface PublicGymPage {
  gymName: string | null;
  logoValue: string | null;
  primaryColor: string;
  accentColor: string;
  templateCode: string | null;
  headline: string | null;
  intro: string | null;
  about: string | null;
  contact: { phone: string | null; email: string | null; address: string | null; mapsUrl: string | null };
  facilities: string[];
  gallery: WebsiteImage[];
  trainers: { id: string; fullName: string; bio: string | null }[];
  plans: { id: string; name: string; planInterval: "monthly" | "quarterly" | "yearly" | null; durationDays: number; benefits: string[]; price: number }[];
  testimonials: WebsiteQuote[];
  seo: { title: string | null; description: string | null };
  enquiriesEnabled: boolean;
  trialsEnabled: boolean;
}
