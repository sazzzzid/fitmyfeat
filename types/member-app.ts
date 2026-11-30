export interface MemberAppSettings {
  appName: string;
  logoValue: string | null;
  primaryColor: string;
  accentColor: string;
  modules: {
    workouts: boolean;
    diet: boolean;
    membership: boolean;
    attendance: boolean;
    announcements: boolean;
    communication: boolean;
  };
  workout: { showInstructions: boolean; showMedia: boolean };
  diet: { showPortions: boolean };
  membership: { showPrice: boolean; showBenefits: boolean; showExpiry: boolean };
  attendance: { qrEnabled: boolean };
  content: { welcomeTitle: string | null; welcomeBody: string | null; supportNote: string | null };
}

export interface MemberAppAccount {
  memberId: string;
  fullName: string;
  accountStatus: "active" | "inactive" | "suspended";
  appEnabled: boolean;
}

export interface MemberAppAnnouncement {
  id: string;
  title: string;
  body: string;
  published: boolean;
  createdAt: string;
}

export interface MemberAppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  delivery: "recorded";
  sent: false;
}

export interface MemberAppMessage {
  id: string;
  memberId: string;
  fullName: string;
  body: string;
  createdAt: string;
  delivery: "recorded";
  sent: false;
}
