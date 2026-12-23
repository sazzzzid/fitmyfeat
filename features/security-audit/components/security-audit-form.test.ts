import { describe, expect, it } from "vitest";
import { auditLogQuery } from "@/features/security-audit/components/security-audit-form";

const GYM = "11111111-1111-4111-8111-111111111111";

describe("security audit query", () => {
  it("omits the admin category and an empty gym id", () => {
    expect(auditLogQuery("admin", "")).toEqual({});
    expect(auditLogQuery("permission", "")).toEqual({ category: "permission" });
  });

  it("sends a gym id and rejects an empty-looking invalid id", () => {
    expect(auditLogQuery("support", GYM)).toEqual({ category: "support", gymId: GYM });
    expect(auditLogQuery("admin", " ")).toEqual({ error: "Audit values are not valid" });
  });
});
