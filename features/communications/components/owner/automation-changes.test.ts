import { describe, expect, it } from "vitest";
import { automationChanges, toDraft } from "@/features/communications/components/owner/automation-changes";
import type { AutomationSetting } from "@/features/communications/types/communication";

const saved: AutomationSetting[] = [
  { trigger: "expiry", enabled: false, templateId: null },
  { trigger: "payment", enabled: true, templateId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" },
  { trigger: "inactive", enabled: false, templateId: null },
];

const templateId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("automationChanges", () => {
  it("sends nothing when the draft matches the saved settings", () => {
    const result = automationChanges(saved, saved.map(toDraft));
    expect(result).toEqual({ ok: true, body: null });
  });

  it("turns one trigger off without a template", () => {
    const draft = saved.map(toDraft);
    draft[1] = { trigger: "payment", enabled: false, templateId: saved[1]?.templateId ?? "" };
    expect(automationChanges(saved, draft)).toEqual({
      ok: true,
      body: { payment: { enabled: false } },
    });
  });

  it("turns one trigger on with its template and leaves the others out", () => {
    const draft = saved.map(toDraft);
    draft[0] = { trigger: "expiry", enabled: true, templateId };
    expect(automationChanges(saved, draft)).toEqual({
      ok: true,
      body: { expiry: { enabled: true, templateId } },
    });
  });

  it("requires a template before a trigger can be turned on", () => {
    const draft = saved.map(toDraft);
    draft[2] = { trigger: "inactive", enabled: true, templateId: "" };
    expect(automationChanges(saved, draft)).toEqual({
      ok: false,
      message: "Choose a template for Inactive",
    });
  });

  it("does not send a template chosen while the trigger stays off", () => {
    const draft = saved.map(toDraft);
    draft[0] = { trigger: "expiry", enabled: false, templateId };
    expect(automationChanges(saved, draft)).toEqual({ ok: true, body: null });
  });
});
