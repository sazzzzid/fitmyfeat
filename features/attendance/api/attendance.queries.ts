import { queryOptions } from "@tanstack/react-query";
import { getAttendance, getAttendanceAlerts, getAttendanceCode, getDailyAttendance, getMonthlyAttendance } from "@/features/attendance/api/attendance.fetchers";
import { attendanceKeys } from "@/features/attendance/api/attendance.keys";

export function attendanceCodeQuery(memberId: string) {
  return queryOptions({
    queryKey: attendanceKeys.attendanceCode(memberId),
    queryFn: () => getAttendanceCode(memberId),
  });
}

export function attendanceHistoryQuery(memberId: string, day: string) {
  return queryOptions({
    queryKey: attendanceKeys.attendanceHistory(memberId, day),
    queryFn: () => getAttendance({
      memberId: memberId || undefined,
      day: day || undefined,
    }),
  });
}

export function dailyAttendanceQuery(day: string) {
  return queryOptions({
    queryKey: attendanceKeys.attendanceDaily(day),
    queryFn: () => getDailyAttendance(day),
  });
}

export function monthlyAttendanceQuery(month: string) {
  return queryOptions({
    queryKey: attendanceKeys.attendanceMonthly(month),
    queryFn: () => getMonthlyAttendance(month),
  });
}

export function attendanceAlertsQuery() {
  return queryOptions({
    queryKey: attendanceKeys.attendanceAlerts,
    queryFn: getAttendanceAlerts,
  });
}
