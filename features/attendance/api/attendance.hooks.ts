"use client";

import { useQuery } from "@tanstack/react-query";
import { attendanceAlertsQuery, attendanceCodeQuery, attendanceHistoryQuery, dailyAttendanceQuery, monthlyAttendanceQuery } from "@/features/attendance/api/attendance.queries";

export function useAttendanceCode(memberId: string, enabled: boolean) {
  return useQuery({ ...attendanceCodeQuery(memberId), enabled });
}

export function useAttendanceHistory(memberId: string, day: string) {
  return useQuery(attendanceHistoryQuery(memberId, day));
}

export function useDailyAttendance(day: string, enabled: boolean) {
  return useQuery({ ...dailyAttendanceQuery(day), enabled });
}

export function useMonthlyAttendance(month: string, enabled: boolean) {
  return useQuery({ ...monthlyAttendanceQuery(month), enabled });
}

export function useAttendanceAlerts() {
  return useQuery(attendanceAlertsQuery());
}
