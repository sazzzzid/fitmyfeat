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
