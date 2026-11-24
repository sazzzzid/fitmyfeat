export const CHANNELS = ["whatsapp", "sms", "push"] as const;
export type Channel = (typeof CHANNELS)[number];

export const AUTOMATION_TRIGGERS = ["expiry", "payment", "inactive"] as const;
export type AutomationTrigger = (typeof AUTOMATION_TRIGGERS)[number];

export const MESSAGE_TRIGGERS = ["manual", ...AUTOMATION_TRIGGERS] as const;
export type MessageTrigger = (typeof MESSAGE_TRIGGERS)[number];

export const MESSAGE_STATUSES = ["sent", "failed"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export interface MessageTemplate {
  id: string;
  channel: Channel;
  name: string;
  body: string;
  isActive: boolean;
  createdAt: string;
}

export interface MessageTemplatesResponse {
  templates: MessageTemplate[];
}

export interface CreateTemplateRequest {
  channel: Channel;
  name: string;
  body: string;
  isActive?: boolean;
}

/** Channel is never sent. An update contains only the fields that changed. */
export interface UpdateTemplateRequest {
  name?: string;
  body?: string;
  isActive?: boolean;
}

export interface ChannelCount {
  channel: Channel;
  sent: number;
  failed: number;
}

export interface CommunicationAnalytics {
  sent: number;
  failed: number;
  channels: ChannelCount[];
}

/** `body` is the text stored at send time. A later template edit does not change it. */
export interface GymMessage {
  id: string;
  memberId: string;
  memberName: string;
  channel: Channel;
  trigger: MessageTrigger;
  status: MessageStatus;
  failureReason: string | null;
  body: string;
  createdAt: string;
}

export interface GymMessagesResponse {
  messages: GymMessage[];
}

export interface SendMessageRequest {
  memberId: string;
  templateId: string;
}

export interface AutomationSetting {
  trigger: AutomationTrigger;
  enabled: boolean;
  templateId: string | null;
}

export interface AutomationsResponse {
  automations: AutomationSetting[];
}

export type AutomationChange = { enabled: false } | { enabled: true; templateId: string };

/** Only triggers that changed are sent. */
export interface UpdateAutomationsRequest {
  expiry?: AutomationChange;
  payment?: AutomationChange;
  inactive?: AutomationChange;
}

export interface RunRemindersResult {
  stored: number;
  remaining: number;
}
