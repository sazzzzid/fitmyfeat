import { AUTOMATION_TRIGGERS, type AutomationSetting, type AutomationTrigger, type UpdateAutomationsRequest } from "@/features/communications/types/communication";
import { triggerLabel } from "@/features/communications/constants";

export interface AutomationDraft {
  trigger: AutomationTrigger;
  enabled: boolean;
  templateId: string;
}

export function toDraft(setting: AutomationSetting): AutomationDraft {
  return {
    trigger: setting.trigger,
    enabled: setting.enabled,
    templateId: setting.templateId ?? "",
  };
}

export type AutomationChanges =
  | { ok: true; body: UpdateAutomationsRequest | null }
  | { ok: false; message: string };

/** Sends only triggers that changed. Turning one on requires an active template id. */
export function automationChanges(
  saved: readonly AutomationSetting[],
  draft: readonly AutomationDraft[],
): AutomationChanges {
  const body: UpdateAutomationsRequest = {};
  for (const trigger of AUTOMATION_TRIGGERS) {
    const current = saved.find((row) => row.trigger === trigger);
    const next = draft.find((row) => row.trigger === trigger);
    if (!current || !next) {
      return { ok: false, message: "Automation values are not valid" };
    }
    const wasEnabled = current.enabled;
    const wasTemplate = current.templateId ?? "";
    if (!next.enabled) {
      if (wasEnabled) {
        body[trigger] = { enabled: false };
      }
      continue;
    }
    if (!wasEnabled || next.templateId !== wasTemplate) {
      if (next.templateId.length === 0) {
        return { ok: false, message: `Choose a template for ${triggerLabel(trigger)}` };
      }
      body[trigger] = { enabled: true, templateId: next.templateId };
    }
  }
  return { ok: true, body: Object.keys(body).length > 0 ? body : null };
}
