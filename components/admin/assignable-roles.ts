import { ROLES } from "@/constants/permissions";

/** Only staff creation assigns Gym_Staff. A staff account's role cannot be changed. */
export function canChangeUserRole(role: string): boolean {
  return role !== ROLES.GYM_STAFF;
}

export function assignableRoleNames(names: readonly string[]): string[] {
  return names.filter((name) => name !== ROLES.GYM_STAFF);
}
