import type { Permission } from "@/constants/permissions";
import type { RoleTemplateName, StaffTitle } from "@/types/staff";

export interface RegisterResponse {
  email: string;
  role: "Gym_Owner";
}

export interface SignInResponse {
  accessToken: string;
}

/** Present only when the account is a staff member. A gym owner omits this. */
export interface StaffSession {
  gymId: string;
  title: StaffTitle;
  template: RoleTemplateName;
  view: boolean;
  create: boolean;
  manage: boolean;
  disabled: boolean;
}

/** GET /auth/me. Role is a database role name, which may be a custom role. */
export interface CurrentUser {
  id: string;
  email: string;
  role: string;
  permissions: Permission[];
  staff?: StaffSession;
}
