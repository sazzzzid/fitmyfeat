import { apiClient } from "@/lib/api/client";
import type { ClassBooking, ClassReport, ClassSession, ClassSlot, GymClass } from "@/types/gym-class";

export async function getClasses(): Promise<{ classes: GymClass[] }> {
  const response = await apiClient.get<{ classes: GymClass[] }>("/classes");
  return response.data;
}

export async function createClass(body: {
  name: string;
  description?: string;
  capacity: number;
  trainerId?: string;
}): Promise<GymClass> {
  const response = await apiClient.post<GymClass>("/classes", body);
  return response.data;
}

export async function updateClass(
  id: string,
  body: {
    name?: string;
    description?: string | null;
    capacity?: number;
    trainerId?: string | null;
    active?: boolean;
  },
): Promise<GymClass> {
  const response = await apiClient.patch<GymClass>(`/classes/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function replaceClassSchedule(id: string, slots: ClassSlot[]): Promise<GymClass> {
  const response = await apiClient.put<GymClass>(`/classes/${encodeURIComponent(id)}/schedule`, { slots });
  return response.data;
}

export async function getClassSessions(day: string): Promise<{ day: string; sessions: ClassSession[] }> {
  const response = await apiClient.get<{ day: string; sessions: ClassSession[] }>("/class-sessions", { params: { day } });
  return response.data;
}

export async function getClassBookings(sessionId: string): Promise<{ bookings: ClassBooking[] }> {
  const response = await apiClient.get<{ bookings: ClassBooking[] }>(`/class-sessions/${encodeURIComponent(sessionId)}/bookings`);
  return response.data;
}

export async function createClassBooking(sessionId: string, memberId: string): Promise<ClassBooking> {
  const response = await apiClient.post<ClassBooking>(`/class-sessions/${encodeURIComponent(sessionId)}/bookings`, { memberId });
  return response.data;
}

export async function approveClassBooking(id: string): Promise<ClassBooking> {
  const response = await apiClient.post<ClassBooking>(`/class-bookings/${encodeURIComponent(id)}/approve`);
  return response.data;
}

export async function cancelClassBooking(id: string): Promise<ClassBooking> {
  const response = await apiClient.post<ClassBooking>(`/class-bookings/${encodeURIComponent(id)}/cancel`);
  return response.data;
}

export async function markClassBooking(id: string, status: "attended" | "missed"): Promise<ClassBooking> {
  const response = await apiClient.patch<ClassBooking>(`/class-bookings/${encodeURIComponent(id)}`, { status });
  return response.data;
}

export async function getClassReport(from: string, to: string): Promise<ClassReport> {
  const response = await apiClient.get<ClassReport>("/classes/reports", { params: { from, to } });
  return response.data;
}
