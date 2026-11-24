import { staffTitleLabel } from "@/components/owner/staff-form-schema";
import type { StaffTitle } from "@/types/staff";

const ACTION_LABEL: Record<string, string> = {
  staff_created: "Staff created",
  staff_updated: "Staff updated",
  staff_disabled: "Staff disabled",
  staff_enabled: "Staff enabled",
  template_updated: "Template updated",
};

const FLAG_LABEL = { view: "View", create: "Create", manage: "Manage" } as const;

export function auditActionLabel(action: string): string {
  return ACTION_LABEL[action] ?? "Updated";
}

/** Readable detail. A password or password hash is never included, even if the payload has one. */
export function formatAuditDetail(entry: { action: string; detail: unknown }): string {
  const detail = isRecord(entry.detail) ? entry.detail : {};
  if (entry.action === "template_updated") {
    return formatTemplate(detail);
  }
  if (entry.action === "staff_created") {
    return formatCreated(detail);
  }
  if (entry.action === "staff_updated") {
    return formatUpdated(detail);
  }
  if (entry.action === "staff_disabled" || entry.action === "staff_enabled") {
    return formatPerson(detail);
  }
  return "Updated.";
}

function formatTemplate(detail: Record<string, unknown>): string {
  const name = typeof detail.name === "string" ? detail.name : "Template";
  const changes = flagChanges(detail.before, detail.after);
  return changes.length > 0 ? `${name}: ${changes.join(", ")}.` : `${name}.`;
}

function formatCreated(detail: Record<string, unknown>): string {
  const parts: string[] = [];
  if (typeof detail.fullName === "string") {
    parts.push(detail.fullName);
  }
  if (typeof detail.email === "string") {
    parts.push(detail.email);
  }
  if (isTitle(detail.title)) {
    parts.push(staffTitleLabel(detail.title));
  }
  if (typeof detail.template === "string") {
    parts.push(`template ${detail.template}`);
  }
  const flags = (["view", "create", "manage"] as const)
    .map((key) => {
      const word = flagWord(detail[key]);
      return word ? `${FLAG_LABEL[key]} ${word}` : null;
    })
    .filter((part): part is string => part !== null);
  const summary = [parts.join(", "), flags.join(", ")].filter((part) => part.length > 0);
  return summary.length > 0 ? `${summary.join(". ")}.` : "Updated.";
}

function formatUpdated(detail: Record<string, unknown>): string {
  const before = isRecord(detail.before) ? detail.before : {};
  const after = isRecord(detail.after) ? detail.after : {};
  const parts: string[] = [];
  if (typeof before.fullName === "string" && typeof after.fullName === "string" && before.fullName !== after.fullName) {
    parts.push(`Name ${before.fullName} to ${after.fullName}`);
  }
  if (isTitle(before.title) && isTitle(after.title) && before.title !== after.title) {
    parts.push(`Title ${staffTitleLabel(before.title)} to ${staffTitleLabel(after.title)}`);
  }
  if (typeof before.template === "string" && typeof after.template === "string" && before.template !== after.template) {
    parts.push(`Template ${before.template} to ${after.template}`);
  }
  parts.push(...flagChanges(before, after));
  if (detail.passwordChanged === true) {
    parts.push("Password changed");
  }
  return parts.length > 0 ? `${parts.join(". ")}.` : "Updated.";
}

function formatPerson(detail: Record<string, unknown>): string {
  const parts: string[] = [];
  if (typeof detail.fullName === "string") {
    parts.push(detail.fullName);
  }
  if (typeof detail.email === "string") {
    parts.push(detail.email);
  }
  return parts.length > 0 ? parts.join(", ") : "Updated.";
}

function flagChanges(beforeValue: unknown, afterValue: unknown): string[] {
  const before = isRecord(beforeValue) ? beforeValue : {};
  const after = isRecord(afterValue) ? afterValue : {};
  const parts: string[] = [];
  for (const key of ["view", "create", "manage"] as const) {
    const from = flagWord(before[key]);
    const to = flagWord(after[key]);
    if (from && to && from !== to) {
      parts.push(`${FLAG_LABEL[key]} ${from} to ${to}`);
    }
  }
  return parts;
}

function flagWord(value: unknown): "On" | "Off" | null {
  if (value === true) {
    return "On";
  }
  if (value === false) {
    return "Off";
  }
  return null;
}

function isTitle(value: unknown): value is StaffTitle {
  return value === "trainer" || value === "reception" || value === "accountant";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
