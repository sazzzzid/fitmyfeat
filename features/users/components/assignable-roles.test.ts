import { describe, expect, it } from "vitest";
import { assignableRoleNames, canChangeUserRole } from "@/features/users/components/assignable-roles";
import { ROLES } from "@/constants/permissions";

describe("assignable roles", () => {
  it("does not offer Gym_Staff and does not change that role", () => {
    expect(canChangeUserRole(ROLES.GYM_STAFF)).toBe(false);
    expect(assignableRoleNames([ROLES.SUPER_ADMIN, ROLES.GYM_OWNER, ROLES.GYM_STAFF, "Front_Desk"])).toEqual([
      ROLES.SUPER_ADMIN,
      ROLES.GYM_OWNER,
      "Front_Desk",
    ]);
  });

  it("keeps owner, super admin, and custom roles assignable", () => {
    expect(canChangeUserRole(ROLES.GYM_OWNER)).toBe(true);
    expect(canChangeUserRole(ROLES.SUPER_ADMIN)).toBe(true);
    expect(canChangeUserRole("Front_Desk")).toBe(true);
  });
});
