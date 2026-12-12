import { describe, expect, it } from "vitest";
import {
  newPasswordMessage,
  newPasswordSchema,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULE_MESSAGE,
} from "@/lib/auth/password-rules";

describe("newPasswordMessage", () => {
  it("rejects 9 characters and accepts 10", () => {
    expect(newPasswordMessage("a".repeat(9))).toBe(PASSWORD_RULE_MESSAGE);
    expect(newPasswordMessage("a".repeat(PASSWORD_MIN_LENGTH))).toBeNull();
  });

  it("accepts 128 characters and rejects 129", () => {
    expect(newPasswordMessage("a".repeat(PASSWORD_MAX_LENGTH))).toBeNull();
    expect(newPasswordMessage("a".repeat(PASSWORD_MAX_LENGTH + 1))).toBe(PASSWORD_RULE_MESSAGE);
  });

  it("counts spaces and does not trim", () => {
    expect(newPasswordMessage(" ".repeat(10))).toBeNull();
    expect(newPasswordMessage(`  ${"a".repeat(7)}`)).toBe(PASSWORD_RULE_MESSAGE);
  });
});

describe("newPasswordSchema", () => {
  it("reports the shared message", () => {
    const result = newPasswordSchema.safeParse("short");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(PASSWORD_RULE_MESSAGE);
    expect(newPasswordSchema.safeParse("long enough").success).toBe(true);
  });
});
