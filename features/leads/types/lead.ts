export const LEAD_SOURCES = ["manual", "website", "walk_in"] as const;
export const LEAD_STAGES = ["new", "contacted", "trial", "converted", "lost"] as const;
export const TRIAL_STATUSES = ["scheduled", "attended", "missed", "cancelled"] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];
export type LeadStage = (typeof LEAD_STAGES)[number];
export type TrialStatus = (typeof TRIAL_STATUSES)[number];

export interface LeadAssignee {
  id: string;
  fullName: string;
}

export interface LeadSummary {
  id: string;
  fullName: string;
  contact: string;
  source: LeadSource;
  stage: LeadStage;
  lostReason: string | null;
  memberId: string | null;
  assignee: LeadAssignee | null;
  createdAt: string;
  nextFollowUp: string | null;
}

export interface LeadFollowUp {
  id: string;
  dueOn: string;
  note: string;
  status: "pending" | "done";
}

export interface LeadTrial {
  id: string;
  trialOn: string;
  status: TrialStatus;
  note: string | null;
}

export interface LeadDetail extends Omit<LeadSummary, "nextFollowUp"> {
  followUps: LeadFollowUp[];
  trials: LeadTrial[];
}

export interface LeadHistoryEvent {
  kind: "created" | "stage" | "assignment" | "follow_up" | "trial" | "note";
  label: string;
  createdAt: string;
}

export interface LeadConversionReport {
  total: number;
  converted: number;
  conversionPercent: number;
  byStage: Record<LeadStage, number>;
  bySource: Record<LeadSource, number>;
}
