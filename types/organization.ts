export const ORGANIZATION_STATUSES = [
  "setup_in_progress",
  "pending",
  "active",
  "inactive",
  "suspended",
  "archived",
] as const;

export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export type LifecycleAction = "activate" | "deactivate" | "suspend" | "restore" | "archive";

export interface OrganizationListItem {
  id: string;
  status: OrganizationStatus;
  /** Exactly four digits, including leading zeros. Set by the server. Not accepted on create or edit. */
  gymCode: string;
  gymName: string | null;
  ownerEmail: string;
  verifiedAt: string | null;
  submittedAt: string | null;
  activatedAt: string | null;
  archivedAt: string | null;
}

export interface OrganizationList {
  organizations: OrganizationListItem[];
  nextCursor: string | null;
}

export interface OrganizationProfile extends OrganizationListItem {
  address: string | null;
  contact: string | null;
  timing: string | null;
  logoValue: string | null;
  contactEmail: string | null;
  description: string | null;
  mapsUrl: string | null;
  ownerDisplayName: string | null;
}

export interface CreateOrganizationRequest {
  ownerEmail: string;
  gymName: string;
  address: string;
  contact: string;
  timing: string;
  contactEmail?: string | null;
  description?: string | null;
  mapsUrl?: string | null;
}

export interface UpdateOrganizationRequest {
  gymName?: string;
  address?: string;
  contact?: string;
  timing?: string;
  contactEmail?: string | null;
  description?: string | null;
  mapsUrl?: string | null;
}

export interface OrganizationHistoryEntry {
  id: string;
  action: string;
  actorEmail: string;
  targetType: string;
  targetId: string;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface OrganizationHistory {
  entries: OrganizationHistoryEntry[];
  nextCursor: string | null;
}

export interface OrganizationBranch {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  isPrimary: boolean;
}

export interface OrganizationBranches {
  branches: OrganizationBranch[];
  maxBranches: number | null;
}
