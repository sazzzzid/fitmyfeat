export interface WebsiteSettings {
  apexDomain: string | null;
  siteName: string;
  supportEmail: string | null;
}

export interface WebsiteSettingsUpdate {
  apexDomain?: string | null;
  siteName?: string;
  supportEmail?: string | null;
}
