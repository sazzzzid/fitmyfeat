export interface PlatformSettings {
  platformName: string;
  supportEmail: string | null;
  webUrl: string | null;
  appUrl: string | null;
  environmentLabel: "staging" | "production";
  allowRegistration: boolean;
  sessionMinutes: number;
  otpEnabled: boolean;
  otpLength: number;
  otpTtlMinutes: number;
  emailEnabled: boolean;
  emailProvider: "none" | "resend";
  emailFrom: string | null;
  smsEnabled: boolean;
  smsProvider: "none" | "msg91";
  smsSenderId: string | null;
  notifyByEmail: boolean;
  notifyBySms: boolean;
  maxUploadBytes: number;
  apiVersion: string;
  rateLimitPerMinute: number;
  maintenance: boolean;
  maintenanceMessage: string;
  locale: "en" | "hi";
  timeZone: string;
  brandName: string;
  primaryColor: string;
  runtimeEnvironment: string;
  emailSecretConfigured: boolean;
  accessTokenMinutes: number;
}

export type PlatformSettingsUpdate = Partial<
  Omit<PlatformSettings, "runtimeEnvironment" | "emailSecretConfigured" | "accessTokenMinutes">
>;
