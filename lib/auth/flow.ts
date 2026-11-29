import { isPublicAuthPath } from "@/lib/auth/session";

export const PASSWORD_MAX_LENGTH = 128;

export const AUTH_COPY = {
  staffDisabled: "Staff account is disabled",
  staffDisabledLine:
    "Staff account is disabled. An owner must re-enable the staff account. Forgot password does not fix this.",
  passwordNotAccepted: "Password is not accepted",
  passwordMismatch: "Passwords do not match",
  resetInvalid: "Password reset is not valid",
  passwordReset: "Password was reset",
} as const;

export function signInFormMessage(message: string): string {
  if (message === AUTH_COPY.staffDisabled) {
    return AUTH_COPY.staffDisabledLine;
  }
  return message;
}

/** Length is 1 to 128 characters. Spaces count. The value is not trimmed. */
export function passwordLengthMessage(password: string): string | null {
  if (password.length < 1 || password.length > PASSWORD_MAX_LENGTH) {
    return AUTH_COPY.passwordNotAccepted;
  }
  return null;
}

/**
 * Client gate before POST /auth/reset-password.
 * A mismatch or a rejected length never reaches the API. Null means the request may be sent.
 */
export function resetPasswordClientMessage(password: string, confirm: string): string | null {
  if (password !== confirm) {
    return AUTH_COPY.passwordMismatch;
  }
  return passwordLengthMessage(password);
}

/** Missing or empty `token` query values are not sent to the API. */
export function resetToken(value: string | null): string | null {
  if (value === null || value.length === 0) {
    return null;
  }
  return value;
}

export function offersNewResetLink(message: string): boolean {
  return message === AUTH_COPY.resetInvalid;
}

export function isSignInRequest(url: string | undefined): boolean {
  if (!url) {
    return false;
  }
  const path = url.split("?")[0] ?? url;
  return path === "/auth/sign-in" || path.endsWith("/auth/sign-in");
}

/** A 401 on a protected page ends the session. Sign-in and the public auth pages stay put. */
export function shouldRedirectToSignIn(input: {
  statusCode: number;
  url?: string;
  pathname: string;
}): boolean {
  if (input.statusCode !== 401) {
    return false;
  }
  if (isSignInRequest(input.url)) {
    return false;
  }
  return !isPublicAuthPath(input.pathname);
}

/** An open session that is disabled leaves the portal. A failed sign-in stays on the form. */
export function shouldLeaveDisabledStaff(input: {
  statusCode: number;
  message: string;
  url?: string;
}): boolean {
  return (
    input.statusCode === 403 &&
    input.message === AUTH_COPY.staffDisabled &&
    !isSignInRequest(input.url)
  );
}
