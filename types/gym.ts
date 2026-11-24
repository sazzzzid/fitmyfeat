import type { GymStatus } from "@/constants/permissions";

export interface Gym {
  id: string;
  status: GymStatus;
  gymName: string | null;
  address: string | null;
  contact: string | null;
  timing: string | null;
  logoValue: string | null;
  /** Optional. Null until the owner sets it. */
  contactEmail: string | null;
  description: string | null;
  mapsUrl: string | null;
}

export interface PendingGym extends Gym {
  ownerEmail: string;
}

export interface PendingGymsResponse {
  gyms: PendingGym[];
}

/** `null` clears `contactEmail`, `description`, or `mapsUrl`. The other fields cannot be cleared. Logo is uploaded, not sent here. */
export interface UpdateGymProfileRequest {
  gymName?: string;
  address?: string;
  contact?: string;
  contactEmail?: string | null;
  description?: string | null;
  mapsUrl?: string | null;
}

export interface UpdateGymSetupRequest {
  gymName?: string;
  timing?: string;
  address?: string;
  contact?: string;
}
