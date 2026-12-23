import { describe, expect, it } from "vitest";
import { formatAuditDetail } from "@/features/audit-log/components/audit-detail";

describe("formatAuditDetail", () => {
  it("names only the template flags that changed", () => {
    const text = formatAuditDetail({
      action: "template_updated",
      detail: {
        name: "Manager",
        before: { view: true, create: true, manage: false },
        after: { view: true, create: true, manage: true },
      },
    });
    expect(text).toContain("Manager");
    expect(text).toContain("Manage");
    expect(text).not.toContain("View");
    expect(text).not.toContain("Create");
  });

  it("reports a password change without revealing a password", () => {
    const text = formatAuditDetail({
      action: "staff_updated",
      detail: {
        before: { fullName: "Ria" },
        after: { fullName: "Ria Sen" },
        passwordChanged: true,
        password: "secret-value",
        passwordHash: "hash-value",
      },
    });
    expect(text).toContain("Ria");
    expect(text).toContain("Ria Sen");
    expect(text).toContain("Password changed");
    expect(text).not.toContain("secret-value");
    expect(text).not.toContain("hash-value");
  });

  it("prints the email and name when staff is disabled", () => {
    const text = formatAuditDetail({
      action: "staff_disabled",
      detail: { email: "ria@gym.test", fullName: "Ria Sen" },
    });
    expect(text).toContain("ria@gym.test");
    expect(text).toContain("Ria Sen");
  });

  it("does not throw for an unknown action", () => {
    const text = formatAuditDetail({ action: "nope", detail: null });
    expect(text.length).toBeGreaterThan(0);
  });
});
