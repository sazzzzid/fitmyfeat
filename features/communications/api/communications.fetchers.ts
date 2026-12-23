import { apiClient } from "@/lib/api/client";
import type {
  AutomationsResponse,
  CommunicationAnalytics,
  CreateTemplateRequest,
  GymMessage,
  GymMessagesResponse,
  MessageTemplate,
  MessageTemplatesResponse,
  RunRemindersResult,
  SendMessageRequest,
  UpdateAutomationsRequest,
  UpdateTemplateRequest,
} from "@/features/communications/types/communication";

export async function getMessageTemplates(): Promise<MessageTemplatesResponse> {
  const response = await apiClient.get<MessageTemplatesResponse>("/message-templates");
  return response.data;
}

export async function createMessageTemplate(body: CreateTemplateRequest): Promise<MessageTemplate> {
  const response = await apiClient.post<MessageTemplate>("/message-templates", body);
  return response.data;
}

export async function updateMessageTemplate(id: string, body: UpdateTemplateRequest): Promise<MessageTemplate> {
  const response = await apiClient.patch<MessageTemplate>(`/message-templates/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getCommunicationAnalytics(from: string, to: string): Promise<CommunicationAnalytics> {
  const response = await apiClient.get<CommunicationAnalytics>("/communications/analytics", {
    params: { from, to },
  });
  return response.data;
}

export async function getGymMessages(from: string, to: string): Promise<GymMessagesResponse> {
  const response = await apiClient.get<GymMessagesResponse>("/gym-communications/messages", {
    params: { from, to },
  });
  return response.data;
}

/** The channel and the stored text come from the template. Do not send either. */
export async function sendGymMessage(body: SendMessageRequest): Promise<GymMessage> {
  const response = await apiClient.post<GymMessage>("/gym-communications/messages", body);
  return response.data;
}

export async function getAutomations(): Promise<AutomationsResponse> {
  const response = await apiClient.get<AutomationsResponse>("/gym-communications/automations");
  return response.data;
}

export async function updateAutomations(body: UpdateAutomationsRequest): Promise<AutomationsResponse> {
  const response = await apiClient.put<AutomationsResponse>("/gym-communications/automations", body);
  return response.data;
}

/** The only way reminders are stored. There is no schedule. */
export async function runReminders(): Promise<RunRemindersResult> {
  const response = await apiClient.post<RunRemindersResult>("/gym-communications/run");
  return response.data;
}
