import { describe, expect, it } from "vitest";
import {
  messageTemplateFormSchema,
  toCreateTemplateRequest,
  toUpdateTemplateRequest,
  unknownPlaceholder,
} from "@/features/communications/schemas/message-template-form-schema";
import type { MessageTemplate } from "@/features/communications/types/communication";

const template: MessageTemplate = {
  id: "11111111-1111-4111-8111-111111111111",
  channel: "sms",
  name: "Remind",
  body: "Hi {{memberName}}",
  isActive: true,
  createdAt: "2026-11-23T10:00:00.000Z",
};

function values(overrides: Record<string, unknown> = {}) {
  return {
    channel: "sms",
    name: "Remind",
    body: "Hi {{memberName}}",
    isActive: true,
    ...overrides,
  };
}

describe("message template body", () => {
  it("accepts the four placeholders and plain text", () => {
    expect(unknownPlaceholder("Hi {{memberName}} at {{gymName}} until {{endDate}}. Due {{unpaidAmount}}.")).toBeNull();
    expect(messageTemplateFormSchema.safeParse(values({ body: "Hello" })).success).toBe(true);
  });

  it("rejects any other placeholder", () => {
    expect(unknownPlaceholder("Call {{phone}}")).toBe("phone");
    expect(messageTemplateFormSchema.safeParse(values({ body: "Call {{phone}}" })).success).toBe(false);
    expect(messageTemplateFormSchema.safeParse(values({ body: "{{ memberName }}" })).success).toBe(false);
  });

  it("rejects an empty body and a body over 500 characters", () => {
    expect(messageTemplateFormSchema.safeParse(values({ body: "" })).success).toBe(false);
    expect(messageTemplateFormSchema.safeParse(values({ body: "a".repeat(501) })).success).toBe(false);
    expect(messageTemplateFormSchema.safeParse(values({ body: "a".repeat(500) })).success).toBe(true);
  });
});

describe("message template name", () => {
  it("rejects spaces only and more than 64 characters", () => {
    expect(messageTemplateFormSchema.safeParse(values({ name: "   " })).success).toBe(false);
    expect(messageTemplateFormSchema.safeParse(values({ name: "n".repeat(65) })).success).toBe(false);
  });
});

describe("template requests", () => {
  it("sends the channel and the active flag when creating", () => {
    expect(toCreateTemplateRequest(values({ isActive: false }))).toEqual({
      channel: "sms",
      name: "Remind",
      body: "Hi {{memberName}}",
      isActive: false,
    });
  });

  it("sends only changed fields and never the channel", () => {
    expect(toUpdateTemplateRequest(values({ name: " Remind " }), template)).toEqual({ name: " Remind " });
    expect(toUpdateTemplateRequest(values({ isActive: false }), template)).toEqual({ isActive: false });
    expect(toUpdateTemplateRequest(values(), template)).toBeNull();
  });
});
