import { apiClient } from "@/lib/api/client";
import type {
  AttendanceAlerts,
  AttendanceCode,
  AttendanceCorrection,
  AttendanceDailyReport,
  AttendanceMonthlyReport,
  AttendanceVisit,
} from "@/features/attendance/types/attendance";

function definedParams(params: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
}

export async function checkInMember(memberId: string): Promise<AttendanceVisit> {
  const response = await apiClient.post<AttendanceVisit>("/attendance/check-in", { memberId });
  return response.data;
}

export async function checkInQr(code: string): Promise<AttendanceVisit> {
  const response = await apiClient.post<AttendanceVisit>("/attendance/qr", { code });
  return response.data;
}

export async function checkOutMember(memberId: string): Promise<AttendanceVisit> {
  const response = await apiClient.post<AttendanceVisit>("/attendance/check-out", { memberId });
  return response.data;
}

export async function getAttendanceCode(memberId: string): Promise<AttendanceCode> {
  const response = await apiClient.get<AttendanceCode>(`/members/${encodeURIComponent(memberId)}/attendance-code`);
  return response.data;
}

export async function getAttendance(filters: { memberId?: string; day?: string }): Promise<{ visits: AttendanceVisit[] }> {
  const response = await apiClient.get<{ visits: AttendanceVisit[] }>("/attendance", {
    params: definedParams({ memberId: filters.memberId, day: filters.day }),
  });
  return response.data;
}

export async function getDailyAttendance(day: string): Promise<AttendanceDailyReport> {
  const response = await apiClient.get<AttendanceDailyReport>("/attendance/reports/daily", { params: { day } });
  return response.data;
}

export async function getMonthlyAttendance(month: string): Promise<AttendanceMonthlyReport> {
  const response = await apiClient.get<AttendanceMonthlyReport>("/attendance/reports/monthly", { params: { month } });
  return response.data;
}

export async function correctAttendance(id: string, body: AttendanceCorrection): Promise<AttendanceVisit> {
  const response = await apiClient.patch<AttendanceVisit>(`/attendance/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getAttendanceAlerts(): Promise<AttendanceAlerts> {
  const response = await apiClient.get<AttendanceAlerts>("/attendance/alerts");
  return response.data;
}
