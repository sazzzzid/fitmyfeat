export interface ClassTrainer {
  id: string;
  fullName: string;
}

export interface ClassSlot {
  weekday: number;
  starts: string;
  ends: string;
}

export interface GymClass {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  active: boolean;
  trainer: ClassTrainer | null;
  slots: ClassSlot[];
}

export interface ClassSession {
  id: string;
  className: string;
  sessionOn: string;
  starts: string;
  ends: string;
  capacity: number;
  trainer: ClassTrainer | null;
  approved: number;
  waiting: number;
}

export type BookingStatus = "requested" | "waiting" | "approved" | "cancelled" | "attended" | "missed";

export interface ClassBooking {
  id: string;
  memberId: string;
  fullName: string;
  status: BookingStatus;
  createdAt: string;
}

export interface ClassReportRow {
  classId: string;
  name: string;
  sessions: number;
  bookings: number;
  attended: number;
}

export interface ClassReport {
  from: string;
  to: string;
  sessionCount: number;
  bookingCount: number;
  attendedCount: number;
  classes: ClassReportRow[];
}
