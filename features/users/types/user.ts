export interface UserAccount {
  email: string;
  role: string;
}

export interface UsersResponse {
  users: UserAccount[];
  nextCursor?: string | null;
}

export interface AssignRoleRequest {
  email: string;
  roleName: string;
}

export interface AssignRoleResponse {
  email: string;
  role: string;
}

export interface UserOrganization {
  id: string;
  gymName: string | null;
  status: string;
}

export interface GymOwnerListItem {
  id: string;
  email: string;
  role: "Gym_Owner";
  disabledAt: string | null;
  lockedAt: string | null;
  verifiedAt: string | null;
  organization: UserOrganization | null;
}

export interface GymOwnerList {
  owners: GymOwnerListItem[];
  nextCursor: string | null;
}

export interface CreatedGymOwner {
  id: string;
  email: string;
  role: "Gym_Owner";
}

export interface UserProfile {
  id: string;
  email: string;
  role: string;
  displayName: string | null;
  contact: string | null;
  disabledAt: string | null;
  lockedAt: string | null;
  verifiedAt: string | null;
  organization: UserOrganization | null;
}

export interface UserLogin {
  id: string;
  result: "success" | "invalid_credentials" | "disabled" | "locked";
  createdAt: string;
}

export interface UserLoginList {
  logins: UserLogin[];
  nextCursor: string | null;
}

export interface UserHistoryEntry {
  id: string;
  action: string;
  actorEmail: string;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface UserHistoryList {
  entries: UserHistoryEntry[];
  nextCursor: string | null;
}

export interface UserSession {
  id: string;
  createdAt: string;
}

export interface UserSessionList {
  sessions: UserSession[];
}

export type UserAccessAction = "activate" | "deactivate" | "lock" | "unlock";
