import { describe, expect, it } from "vitest";
import { ROLES } from "@/constants/permissions";
import { documentBrand, PLATFORM_ICON, PLATFORM_NAME } from "@/features/shell/components/tab-brand";

describe("documentBrand", () => {
  it("uses the FitMyFeat mark for a super admin", () => {
    expect(
      documentBrand({ role: ROLES.SUPER_ADMIN, gymSettled: true, gymName: "Iron", logoUrl: "https://api/logo.png" }),
    ).toEqual({ title: PLATFORM_NAME, icon: PLATFORM_ICON });
  });

  it("uses the gym name and uploaded logo for an owner", () => {
    expect(
      documentBrand({
        role: ROLES.GYM_OWNER,
        gymSettled: true,
        gymName: " Iron Works ",
        logoUrl: "https://api.example/uploads/gym-logos/gym-1.png",
      }),
    ).toEqual({ title: "Iron Works", icon: "https://api.example/uploads/gym-logos/gym-1.png" });
  });

  it("uses initials when the owner has no uploaded logo", () => {
    const brand = documentBrand({ role: ROLES.GYM_OWNER, gymSettled: true, gymName: "Iron Works", logoUrl: null });
    expect(brand?.title).toBe("Iron Works");
    expect(brand?.icon.startsWith("data:image/svg+xml,")).toBe(true);
    expect(decodeURIComponent(brand?.icon ?? "")).toContain("IW");
  });

  it("waits until the owner gym request has settled", () => {
    expect(documentBrand({ role: ROLES.GYM_OWNER, gymSettled: false, gymName: null, logoUrl: null })).toBeNull();
  });

  it("names an owner gym that has no name yet", () => {
    expect(documentBrand({ role: ROLES.GYM_OWNER, gymSettled: true, gymName: "  ", logoUrl: null })?.title).toBe(
      "Unnamed gym",
    );
  });

  it("does not apply the platform mark to staff", () => {
    expect(documentBrand({ role: ROLES.GYM_STAFF, gymSettled: true, gymName: null, logoUrl: null })).toBeNull();
  });
});
