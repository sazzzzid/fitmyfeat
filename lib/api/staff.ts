import { apiClient } from "@/lib/api/client";
import type {
  CreateStaffRequest,
  RoleTemplate,
  RoleTemplatesResponse,
  StaffDayAttendance,
  StaffLeave,
  StaffListResponse,
  StaffMember,
  StaffProfile,
  StaffProfilePatch,
  StaffRosterMember,
  StaffShift,
  UpdateStaffRequest,
  UpdateTemplateRequest,
} from "@/types/staff";

export async function getRoleTemplates(): Promise<RoleTemplatesResponse> {
  const response = await apiClient.get<RoleTemplatesResponse>("/role-templates");
  return response.data;
}

export async function updateRoleTemplate(name: string, body: UpdateTemplateRequest): Promise<RoleTemplate> {
  const response = await apiClient.patch<RoleTemplate>(`/role-templates/${encodeURIComponent(name)}`, body);
  return response.data;
}

export async function getStaff(): Promise<StaffListResponse> {
  const response = await apiClient.get<StaffListResponse>("/staff");
  return response.data;
}

export async function createStaff(body: CreateStaffRequest): Promise<StaffMember> {
  const response = await apiClient.post<StaffMember>("/staff", body);
  return response.data;
}

export async function updateStaff(id: string, body: UpdateStaffRequest): Promise<StaffMember> {
  const response = await apiClient.patch<StaffMember>(`/staff/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function disableStaff(id: string): Promise<StaffMember> {
  const response = await apiClient.post<StaffMember>(`/staff/${encodeURIComponent(id)}/disable`);
  return response.data;
}

export async function enableStaff(id: string): Promise<StaffMember> {
  const response = await apiClient.post<StaffMember>(`/staff/${encodeURIComponent(id)}/enable`);
  return response.data;
}

export async function getTrainers(): Promise<{ staff: StaffRosterMember[] }> {
  const response = await apiClient.get<{ staff: StaffRosterMember[] }>("/staff/trainers");
  return response.data;
}

export async function getReception(): Promise<{ staff: StaffRosterMember[] }> {
  const response = await apiClient.get<{ staff: StaffRosterMember[] }>("/staff/reception");
  return response.data;
}

export async function getManagers(): Promise<{ staff: StaffRosterMember[] }> {
  const response = await apiClient.get<{ staff: StaffRosterMember[] }>("/staff/managers");
  return response.data;
}

export async function getStaffProfile(id: string): Promise<StaffProfile> {
  const response = await apiClient.get<StaffProfile>(`/staff/${encodeURIComponent(id)}/profile`);
  return response.data;
}

export async function updateStaffProfile(id: string, body: StaffProfilePatch): Promise<StaffProfile> {
  const response = await apiClient.patch<StaffProfile>(`/staff/${encodeURIComponent(id)}/profile`, body);
  return response.data;
}

export async function replaceStaffShifts(id: string, shifts: StaffShift[]): Promise<StaffProfile> {
  const response = await apiClient.put<StaffProfile>(`/staff/${encodeURIComponent(id)}/shifts`, { shifts });
  return response.data;
}

export async function markStaffAttendance(
  id: string,
  body: { day: string; status: "present" | "absent" },
): Promise<{ staffId: string; day: string; status: "present" | "absent" }> {
  const response = await apiClient.post<{ staffId: string; day: string; status: "present" | "absent" }>(
    `/staff/${encodeURIComponent(id)}/attendance`,
    body,
  );
  return response.data;
}

export async function getStaffAttendance(day: string): Promise<StaffDayAttendance> {
  const response = await apiClient.get<StaffDayAttendance>("/staff/attendance", { params: { day } });
  return response.data;
}

export async function requestStaffLeave(
  id: string,
  body: { startsOn: string; endsOn: string; reason: string },
): Promise<StaffLeave> {
  const response = await apiClient.post<StaffLeave>(`/staff/${encodeURIComponent(id)}/leave`, body);
  return response.data;
}

export async function approveStaffLeave(id: string): Promise<StaffLeave> {
  const response = await apiClient.post<StaffLeave>(`/staff-leave/${encodeURIComponent(id)}/approve`);
  return response.data;
}

export async function rejectStaffLeave(id: string): Promise<StaffLeave> {
  const response = await apiClient.post<StaffLeave>(`/staff-leave/${encodeURIComponent(id)}/reject`);
  return response.data;
}

export async function assignTrainer(memberId: string, staffId: string): Promise<{ memberId: string; staffId: string; fullName: string }> {
  const response = await apiClient.put<{ memberId: string; staffId: string; fullName: string }>(
    `/members/${encodeURIComponent(memberId)}/trainer`,
    { staffId },
  );
  return response.data;
}

export async function clearTrainer(memberId: string): Promise<{ deleted: true }> {
  const response = await apiClient.delete<{ deleted: true }>(`/members/${encodeURIComponent(memberId)}/trainer`);
  return response.data;
}
