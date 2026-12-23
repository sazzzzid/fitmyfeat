import { z } from "zod";
import { CHANNELS, type Channel, type CreateTemplateRequest, type MessageTemplate, type UpdateTemplateRequest } from "@/features/communications/types/communication";

/** Mirrors the backend template rules. The backend stays authoritative. */
const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;
const PLACEHOLDER = /\{\{([^{}]*)\}\}/g;
const ALLOWED_PLACEHOLDERS = new Set(["memberName", "gymName", "endDate", "unpaidAmount"]);

export const TEMPLATE_PLACEHOLDERS = [
  { token: "{{memberName}}", hint: "Member name" },
  { token: "{{gymName}}", hint: "Gym name" },
  { token: "{{endDate}}", hint: "Membership end date, YYYY-MM-DD, or empty when there is no membership" },
  { token: "{{unpaidAmount}}", hint: "Unpaid amount in rupees with two decimals, such as 12.50" },
] as const;

export function isChannel(value: string): value is Channel {
  return (CHANNELS as readonly string[]).includes(value);
}

export function unknownPlaceholder(body: string): string | null {
  for (const match of body.matchAll(PLACEHOLDER)) {
    const name = match[1] ?? "";
    if (!ALLOWED_PLACEHOLDERS.has(name)) {
      return name.length > 0 ? name : "{{}}";
    }
  }
  return null;
}

export const messageTemplateFormSchema = z.object({
  channel: z.string().refine((value) => (CHANNELS as readonly string[]).includes(value), "Choose a channel"),
  // Stored exactly as submitted, so the name is not trimmed.
  name: z
    .string()
    .min(1, "Name is required")
    .max(64, "Name must be 64 characters or fewer")
    .regex(NOT_ONLY_WHITESPACE, "Name is required"),
  body: z.string().superRefine((value, ctx) => {
    if (value.length < 1 || value.length > 500) {
      ctx.addIssue({ code: "custom", message: "Body must be 1 to 500 characters" });
      return;
    }
    const placeholder = unknownPlaceholder(value);
    if (placeholder) {
      ctx.addIssue({
        code: "custom",
        message: "Use only {{memberName}}, {{gymName}}, {{endDate}}, and {{unpaidAmount}}",
      });
    }
  }),
  isActive: z.boolean(),
});

export type MessageTemplateFormValues = z.infer<typeof messageTemplateFormSchema>;

export const EMPTY_TEMPLATE_FORM: MessageTemplateFormValues = {
  channel: "",
  name: "",
  body: "",
  isActive: true,
};

export function toTemplateFormValues(template: MessageTemplate): MessageTemplateFormValues {
  return {
    channel: template.channel,
    name: template.name,
    body: template.body,
    isActive: template.isActive,
  };
}

export function toCreateTemplateRequest(values: MessageTemplateFormValues): CreateTemplateRequest {
  const parsed = messageTemplateFormSchema.parse(values);
  if (!isChannel(parsed.channel)) {
    throw new Error("Choose a channel");
  }
  return {
    channel: parsed.channel,
    name: parsed.name,
    body: parsed.body,
    isActive: parsed.isActive,
  };
}

/** Returns null when nothing changed, so no request is sent. Channel is never included. */
export function toUpdateTemplateRequest(
  values: MessageTemplateFormValues,
  template: MessageTemplate,
): UpdateTemplateRequest | null {
  const parsed = messageTemplateFormSchema.parse(values);
  const body: UpdateTemplateRequest = {};
  if (parsed.name !== template.name) {
    body.name = parsed.name;
  }
  if (parsed.body !== template.body) {
    body.body = parsed.body;
  }
  if (parsed.isActive !== template.isActive) {
    body.isActive = parsed.isActive;
  }
  return Object.keys(body).length > 0 ? body : null;
}
