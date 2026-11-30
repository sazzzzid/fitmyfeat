export interface GymReports {
  generatedAt: string;
  members: { total: number; active: number; inactive: number; left: number };
  membership: { plans: { productName: string | null; count: number }[] };
  attendance: { recorded: true; today: number; month: { day: string; present: number }[] };
  renewals: { thisMonth: number; last30Days: number };
  leads: { recorded: true; enquiries: number; conversions: number; conversionPercent: number };
  trainers: { trainers: { id: string; fullName: string; disabled: boolean; assignedMembers: number; presentDays: number }[] };
  classes: { recorded: true; sessionCount: number; bookingCount: number; attendedCount: number };
  retention: { total: number; retained: number; left: number; retentionPercent: number };
  branches: {
    branches: { id: string; name: string; members: number; activeMembers: number }[];
    unassigned: { members: number; activeMembers: number };
  };
  activity: { events: { id: string; action: string; actorEmail: string; createdAt: string }[] };
}
