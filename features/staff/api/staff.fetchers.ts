import { apiClient } from "@/lib/api/client";
import type {
  CreateStaffRequest,
  RoleTemplate,
  RoleTemplatesResponse,
  StaffListResponse,
  StaffMember,
  StaffProfile,
  StaffProfilePatch,
  StaffRosterMember,
  UpdateStaffRequest,
  UpdateTemplateRequest,
} from "@/features/staff/types/staff";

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
