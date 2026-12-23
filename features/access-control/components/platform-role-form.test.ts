import { describe, expect, it } from "vitest";
import {
  auditDetailText,
  groupsForRole,
  permissionLocked,
  roleDepth,
  rolePatch,
} from "@/features/access-control/components/platform-role-form";
import type { PlatformRole } from "@/features/access-control/types/platform-role";

function role(change: Partial<PlatformRole> & Pick<PlatformRole, "name" | "rank">): PlatformRole {
  return {
    description: null,
    parentRole: null,
    platformAccess: false,
    supportAccess: false,
    privileged: false,
    builtIn: false,
    permissions: {},
    ...change,
  };
}

describe("platform roles", () => {
  it("indents a child under its parent", () => {
    const roles = [
      role({ name: "Super_Admin", rank: 100, builtIn: true }),
      role({ name: "Platform_Admin", rank: 80, parentRole: "Super_Admin" }),
      role({ name: "Support_Admin", rank: 40, parentRole: "Platform_Admin" }),
    ];
    expect(roleDepth(roles[2]!, roles)).toBe(2);
  });

  it("lets a built-in role change only its description", () => {
    const builtIn = role({ name: "Super_Admin", rank: 100, builtIn: true, description: "Complete" });
    expect(
      rolePatch(
        {
          description: "Updated",
          rank: "1",
          parentRole: "none",
          platformAccess: false,
          supportAccess: true,
          privileged: true,
        },
        builtIn,
      ),
    ).toEqual({ description: "Updated" });
  });

  it("rejects support and privileged together and hides the privileged group", () => {
    const custom = role({ name: "Custom", rank: 30, platformAccess: true });
    expect(
      rolePatch(
        {
          description: "",
          rank: "30",
          parentRole: "none",
          platformAccess: true,
          supportAccess: true,
          privileged: true,
        },
        custom,
      ),
    ).toEqual({ error: "Role values are not valid" });
    expect(groupsForRole([{ code: "read_only" }, { code: "privileged_access" }], false).map((group) => group.code)).toEqual([
      "read_only",
    ]);
    expect(permissionLocked("Super_Admin", "manage_roles")).toBe(true);
    expect(permissionLocked("Platform_Admin", "manage_roles")).toBe(false);
  });

  it("omits password, token, and hash fields from audit detail", () => {
    expect(auditDetailText({ permission: "review_gyms", state: "enabled", password: "secret", token: "abc" })).toBe(
      "permission: review_gyms · state: enabled",
    );
  });
});
