import { z } from "zod";

/** Rule for every new password (register, reset, owner create, staff create and change). Sign-in checks nothing. */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_RULE_MESSAGE = `Password must be ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters`;

/** Spaces count and the value is not trimmed. Null means the password may be sent. */
export function newPasswordMessage(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return PASSWORD_RULE_MESSAGE;
  }
  return null;
}

export const newPasswordSchema = z
  .string()
  .refine((password) => newPasswordMessage(password) === null, PASSWORD_RULE_MESSAGE);
