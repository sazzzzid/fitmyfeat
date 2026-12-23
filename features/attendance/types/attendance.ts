export type AttendanceSource = "manual" | "qr";

export interface AttendanceVisit {
  id: string;
  memberId: string;
  fullName: string;
  source: AttendanceSource;
  checkedInAt: string;
  checkedOutAt: string | null;
  note: string | null;
  correctedAt: string | null;
}

export interface AttendanceCode {
  memberId: string;
  code: string;
}

export interface AttendanceDailyReport {
  day: string;
  present: number;
  stillIn: number;
  visits: AttendanceVisit[];
}

export interface AttendanceMonthDay {
  day: string;
  present: number;
}

export interface AttendanceMonthlyReport {
  month: string;
  visitCount: number;
  presentMembers: number;
  days: AttendanceMonthDay[];
}

export interface AttendanceCorrection {
  checkedInAt?: string;
  checkedOutAt?: string | null;
  note?: string | null;
}

export interface AttendanceAbsentMember {
  memberId: string;
  fullName: string;
  lastVisitAt: string | null;
}

export interface AttendanceOpenVisit {
  visitId: string;
  memberId: string;
  fullName: string;
  checkedInAt: string;
}

export interface AttendanceAlerts {
  absent: AttendanceAbsentMember[];
  openOvernight: AttendanceOpenVisit[];
}
