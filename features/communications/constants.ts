import type { AutomationTrigger, Channel, MessageStatus, MessageTrigger } from "@/features/communications/types/communication";

const CHANNEL_LABEL: Record<Channel, string> = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  push: "Push",
};

export function channelLabel(channel: Channel): string {
  return CHANNEL_LABEL[channel];
}

const TRIGGER_LABEL: Record<MessageTrigger, string> = {
  manual: "Manual",
  expiry: "Expiry",
  payment: "Payment",
  inactive: "Inactive",
};

export function triggerLabel(trigger: MessageTrigger): string {
  return TRIGGER_LABEL[trigger];
}

export const AUTOMATION_DETAIL: Record<AutomationTrigger, string> = {
  expiry: "Membership is active and ends within 7 days",
  payment: "Member still has an unpaid gap between list price and amount received",
  inactive: "14 days with no in-effect membership",
};

const STATUS_LABEL: Record<MessageStatus, string> = {
  sent: "Sent",
  failed: "Failed",
};

export function messageStatusLabel(status: MessageStatus): string {
  return STATUS_LABEL[status];
}

export function templateOptionLabel(template: { name: string; channel: Channel; isActive: boolean }): string {
  const label = `${template.name} · ${channelLabel(template.channel)}`;
  return template.isActive ? label : `${label} (inactive)`;
}
