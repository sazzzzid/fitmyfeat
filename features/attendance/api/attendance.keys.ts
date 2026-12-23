import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const attendanceKeys = {
  /** Prefix of every attendance query. */
  attendance: queryKeyRoots.attendance,
  attendanceHistory: (memberId: string, day: string) => [...queryKeyRoots.attendance, "history", memberId, day] as const,
  attendanceDaily: (day: string) => [...queryKeyRoots.attendance, "daily", day] as const,
  attendanceMonthly: (month: string) => [...queryKeyRoots.attendance, "monthly", month] as const,
  attendanceAlerts: [...queryKeyRoots.attendance, "alerts"] as const,
  attendanceCode: (memberId: string) => [...queryKeyRoots.attendance, "code", memberId] as const,
};
