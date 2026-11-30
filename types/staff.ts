export type StaffTitle = "trainer" | "reception" | "accountant";

export type RoleTemplateName = "Owner" | "Manager" | "Staff";

export interface RoleTemplate {
  name: RoleTemplateName;
  view: boolean;
  create: boolean;
  manage: boolean;
}

export interface RoleTemplatesResponse {
  templates: RoleTemplate[];
}

export interface UpdateTemplateRequest {
  view?: boolean;
  create?: boolean;
  manage?: boolean;
}

/** A staff response never includes a password or a password hash. */
export interface StaffMember {
  id: string;
  email: string;
  fullName: string;
  title: StaffTitle;
  template: RoleTemplateName;
  view: boolean;
  create: boolean;
  manage: boolean;
  disabled: boolean;
  createdAt: string;
}

export interface StaffListResponse {
  staff: StaffMember[];
}

export interface CreateStaffRequest {
  email: string;
  password: string;
  fullName: string;
  title: StaffTitle;
  template: RoleTemplateName;
}

export interface StaffRosterMember extends StaffMember {
  phone: string | null;
  bio: string | null;
}

export interface StaffShift {
  weekday: number;
  starts: string;
  ends: string;
}

export interface StaffLeave {
  id: string;
  startsOn: string;
  endsOn: string;
  reason: string;
  status: "requested" | "approved" | "rejected";
  decidedAt: string | null;
}

export interface StaffProfile extends StaffRosterMember {
  shifts: StaffShift[];
  attendance: { day: string; status: "present" | "absent" }[];
  leave: StaffLeave[];
  members: { id: string; fullName: string }[];
}

export interface StaffDayAttendance {
  day: string;
  attendance: { staffId: string; fullName: string; status: "present" | "absent" }[];
}

export interface StaffProfilePatch {
  phone?: string | null;
  bio?: string | null;
}

/** At least one field. `template` must not be sent together with a flag. */
export interface UpdateStaffRequest {
  fullName?: string;
  title?: StaffTitle;
  template?: RoleTemplateName;
  view?: boolean;
  create?: boolean;
  manage?: boolean;
  password?: string;
}
