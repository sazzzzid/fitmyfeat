export interface GymJoinCode {
  joinCode: string;
  payload: string;
}

export const JOIN_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export type JoinRequestStatus = (typeof JOIN_REQUEST_STATUSES)[number];

export interface GymJoinRequest {
  id: string;
  fullName: string;
  contact: string;
  imageValue: string;
  status: JoinRequestStatus;
  memberId: string | null;
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface GymJoinRequestList {
  requests: GymJoinRequest[];
  nextCursor: string | null;
}

export interface JoinSubmitResult {
  id: string;
  status: "pending";
}

export interface JoinRejectResult {
  id: string;
  status: "rejected";
  reason: string | null;
}
