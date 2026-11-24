import { describe, expect, it } from "vitest";
import {
  createStaffSchema,
  staffPasswordSchema,
  staffTitleLabel,
  toCreateRequest,
  toDetailsPatch,
  toFlagsPatch,
  toPasswordPatch,
  toTemplatePatch,
  type CreateStaffValues,
} from "@/components/owner/staff-form-schema";

const valid: CreateStaffValues = {
  email: "ria@gym.test",
  password: "secret",
  fullName: "Ria Sen",
  title: "trainer",
  template: "Staff",
};

describe("createStaffSchema", () => {
  it("accepts a staff member and does not trim the name or the password", () => {
    const values = { ...valid, email: "  ria@gym.test\n", fullName: " Ria ", password: " secret " };
    expect(createStaffSchema.safeParse(values).success).toBe(true);
    expect(toCreateRequest(values)).toEqual({
      email: "ria@gym.test",
      password: " secret ",
      fullName: " Ria ",
      title: "trainer",
      template: "Staff",
    });
    expect(Object.keys(toCreateRequest(values)).sort()).toEqual([
      "email",
      "fullName",
      "password",
      "template",
      "title",
    ]);
  });

  it("rejects a whitespace-only name and a name over 100 characters", () => {
    expect(createStaffSchema.safeParse({ ...valid, fullName: "   " }).success).toBe(false);
    expect(createStaffSchema.safeParse({ ...valid, fullName: "\t" }).success).toBe(false);
    expect(createStaffSchema.safeParse({ ...valid, fullName: "a".repeat(101) }).success).toBe(false);
    expect(createStaffSchema.safeParse({ ...valid, fullName: ` ${"a".repeat(99)}` }).success).toBe(true);
  });

  it("accepts a 128 character password and rejects empty or longer", () => {
    expect(staffPasswordSchema.safeParse("").success).toBe(false);
    expect(staffPasswordSchema.safeParse("a".repeat(128)).success).toBe(true);
    expect(staffPasswordSchema.safeParse("a".repeat(129)).success).toBe(false);
    expect(createStaffSchema.safeParse({ ...valid, password: "" }).success).toBe(false);
    expect(createStaffSchema.safeParse({ ...valid, password: "a".repeat(128) }).success).toBe(true);
    expect(createStaffSchema.safeParse({ ...valid, password: "a".repeat(129) }).success).toBe(false);
  });
});

describe("staff patches", () => {
  const staff = {
    fullName: "Ria Sen",
    title: "trainer" as const,
    view: true,
    create: false,
    manage: false,
  };

  it("sends only a changed flag and never a template", () => {
    const body = toFlagsPatch({ view: false, create: false, manage: false }, staff);
    expect(body).toEqual({ view: false });
    expect(body).not.toHaveProperty("template");
  });

  it("sends only the template when applying one", () => {
    const body = toTemplatePatch("Manager");
    expect(body).toEqual({ template: "Manager" });
    expect(body).not.toHaveProperty("view");
    expect(body).not.toHaveProperty("create");
    expect(body).not.toHaveProperty("manage");
  });

  it("sends only a password", () => {
    expect(toPasswordPatch("next-secret")).toEqual({ password: "next-secret" });
    expect(toPasswordPatch("")).toBeNull();
  });

  it("sends only a changed name or title", () => {
    expect(toDetailsPatch(staff, staff)).toBeNull();
    expect(toDetailsPatch({ ...staff, fullName: "Ria S." }, staff)).toEqual({ fullName: "Ria S." });
    expect(toDetailsPatch({ ...staff, title: "accountant" }, staff)).toEqual({ title: "accountant" });
  });
});

describe("staffTitleLabel", () => {
  it("labels the three titles", () => {
    expect(staffTitleLabel("trainer")).toBe("Trainer");
    expect(staffTitleLabel("reception")).toBe("Reception");
    expect(staffTitleLabel("accountant")).toBe("Accountant");
  });
});
