import { apiClient } from "@/lib/api/client";
import type {
  MemberAppAccount,
  MemberAppAnnouncement,
  MemberAppMessage,
  MemberAppNotification,
  MemberAppSettings,
} from "@/types/member-app";

export async function getMemberApp(): Promise<MemberAppSettings> {
  const response = await apiClient.get<MemberAppSettings>("/member-app");
  return response.data;
}

export async function saveMemberAppBranding(body: {
  appName?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
}): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/branding", body);
  return response.data;
}

export async function saveMemberAppModules(body: Partial<MemberAppSettings["modules"]>): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/modules", body);
  return response.data;
}

export async function saveMemberAppWorkout(body: Partial<MemberAppSettings["workout"]>): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/workout", body);
  return response.data;
}

export async function saveMemberAppDiet(body: Partial<MemberAppSettings["diet"]>): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/diet", body);
  return response.data;
}

export async function saveMemberAppMembership(body: Partial<MemberAppSettings["membership"]>): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/membership", body);
  return response.data;
}

export async function saveMemberAppAttendance(body: Partial<MemberAppSettings["attendance"]>): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/attendance", body);
  return response.data;
}

export async function saveMemberAppContent(body: {
  welcomeTitle?: string | null;
  welcomeBody?: string | null;
  supportNote?: string | null;
}): Promise<MemberAppSettings> {
  const response = await apiClient.put<MemberAppSettings>("/member-app/content", body);
  return response.data;
}

export async function getMemberAppAccounts(): Promise<{ accounts: MemberAppAccount[] }> {
  const response = await apiClient.get<{ accounts: MemberAppAccount[] }>("/member-app/accounts");
  return response.data;
}

export async function setMemberAppAccess(memberId: string, enabled: boolean): Promise<{ memberId: string; appEnabled: boolean }> {
  const action = enabled ? "enable" : "disable";
  const response = await apiClient.post<{ memberId: string; appEnabled: boolean }>(
    `/member-app/accounts/${encodeURIComponent(memberId)}/${action}`,
  );
  return response.data;
}

export async function getMemberAppAnnouncements(): Promise<{ announcements: MemberAppAnnouncement[] }> {
  const response = await apiClient.get<{ announcements: MemberAppAnnouncement[] }>("/member-app/announcements");
  return response.data;
}

export async function createMemberAppAnnouncement(body: {
  title: string;
  body: string;
  published?: boolean;
}): Promise<MemberAppAnnouncement> {
  const response = await apiClient.post<MemberAppAnnouncement>("/member-app/announcements", body);
  return response.data;
}

export async function updateMemberAppAnnouncement(
  id: string,
  body: { title?: string; body?: string; published?: boolean },
): Promise<MemberAppAnnouncement> {
  const response = await apiClient.patch<MemberAppAnnouncement>(`/member-app/announcements/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getMemberAppNotifications(): Promise<{ notifications: MemberAppNotification[] }> {
  const response = await apiClient.get<{ notifications: MemberAppNotification[] }>("/member-app/notifications");
  return response.data;
}

export async function createMemberAppNotification(body: { title: string; body: string }): Promise<MemberAppNotification> {
  const response = await apiClient.post<MemberAppNotification>("/member-app/notifications", body);
  return response.data;
}

export async function getMemberAppMessages(memberId?: string): Promise<{ messages: MemberAppMessage[] }> {
  const response = await apiClient.get<{ messages: MemberAppMessage[] }>("/member-app/messages", {
    params: memberId ? { memberId } : undefined,
  });
  return response.data;
}

export async function createMemberAppMessage(body: { memberId: string; body: string }): Promise<MemberAppMessage> {
  const response = await apiClient.post<MemberAppMessage>("/member-app/messages", body);
  return response.data;
}
