export interface GymOverviewRegistration {
  id: string;
  fullName: string;
  createdAt: string;
}

export interface GymOverviewExpiring {
  memberId: string;
  fullName: string;
  productName: string | null;
  currentPeriodEnd: string | null;
}

export interface GymOverviewDistribution {
  productName: string | null;
  count: number;
}

export interface GymOverviewTrainer {
  id: string;
  fullName: string;
  disabled: boolean;
}

export type GymOverviewNotificationKind = "new_registrations" | "expiring_memberships";

export interface GymOverviewNotification {
  kind: GymOverviewNotificationKind;
  count: number;
}

export type GymOverviewActivityKind = "audit" | "member_registered" | "membership_payment";

/** `actorEmail` is only present for audit rows. `label` is only present for a new member. */
export interface GymOverviewActivity {
  id: string;
  kind: GymOverviewActivityKind;
  action: string;
  createdAt: string;
  actorEmail?: string;
  label?: string;
}

export interface GymOverview {
  gymId: string;
  gymName: string | null;
  generatedAt: string;
  activeMembers: number;
  inactiveMembers: number;
  leftMembers: number;
  newRegistrations: {
    days: number;
    count: number;
    members: GymOverviewRegistration[];
  };
  expiringMemberships: GymOverviewExpiring[];
  membershipDistribution: GymOverviewDistribution[];
  attendance: { recorded: boolean; today: number; month: { day: string; present: number }[] };
  leads: { recorded: boolean; enquiries: number; conversions: number };
  renewals: { thisMonth: number; last30Days: number };
  classes: { recorded: boolean; upcoming: string[] };
  trainers: {
    trainerCount: number;
    activeTrainerCount: number;
    staffCount: number;
    disabledStaffCount: number;
    trainers: GymOverviewTrainer[];
  };
  notifications: GymOverviewNotification[];
  recentActivities: GymOverviewActivity[];
}
