import { API_MESSAGES } from "@/constants/api-messages";
import { ROUTES } from "@/constants/routes";
import { isPublicAuthPath } from "@/lib/session/session";

export const AUTH_COPY = {
  staffDisabled: API_MESSAGES.staffDisabled,
  staffDisabledLine:
    "Staff account is disabled. An owner must re-enable the staff account. Forgot password does not fix this.",
  passwordMismatch: "Passwords do not match",
  resetInvalid: API_MESSAGES.resetInvalid,
  passwordReset: "Password was reset",
  tooManyAttempts: "Too many attempts, try again later",
  sessionEnded: "Your session ended.",
  sessionEndedLine: "Sign in again to continue.",
} as const;

export function signInFormMessage(message: string): string {
  if (message === AUTH_COPY.staffDisabled) {
    return AUTH_COPY.staffDisabledLine;
  }
  return message;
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

function requestPath(url: string | undefined): string | null {
  if (!url) {
    return null;
  }
  return url.split("?")[0] ?? url;
}

export function isSignInRequest(url: string | undefined): boolean {
  const path = requestPath(url);
  return path !== null && (path === "/auth/sign-in" || path.endsWith("/auth/sign-in"));
}

function isSignOutRequest(url: string | undefined): boolean {
  const path = requestPath(url);
  return path !== null && (path === "/auth/sign-out" || path.endsWith("/auth/sign-out"));
}

export function isReadMethod(method: string | undefined): boolean {
  const value = (method ?? "get").toLowerCase();
  return value === "get" || value === "head" || value === "options";
}

/**
 * A 401 on a change (POST, PUT, PATCH, DELETE) keeps the page and asks for sign-in in a dialog,
 * then the request is sent once more. Sign-in, sign-out, the public pages, and a retried request
 * are not held.
 */
export function shouldHoldForSignIn(input: {
  statusCode: number;
  method: string | undefined;
  url: string | undefined;
  pathname: string;
  retried: boolean;
}): boolean {
  return (
    input.statusCode === 401 &&
    !input.retried &&
    !isReadMethod(input.method) &&
    !isSignInRequest(input.url) &&
    !isSignOutRequest(input.url) &&
    !isPublicAuthPath(input.pathname)
  );
}

export type UnauthorizedQueryAction = "none" | "dialog" | "redirect";

/**
 * A 401 on a query that already shows data, or while the dialog is open, opens the dialog so
 * the page and any typing stay. A 401 with nothing on screen goes to sign-in with `next`.
 */
export function unauthorizedQueryAction(input: {
  statusCode: number;
  pathname: string;
  hadData: boolean;
  dialogOpen: boolean;
  leavingDisabledStaff: boolean;
}): UnauthorizedQueryAction {
  if (input.statusCode !== 401 || input.leavingDisabledStaff || isPublicAuthPath(input.pathname)) {
    return "none";
  }
  return input.hadData || input.dialogOpen ? "dialog" : "redirect";
}

const NEXT_BASE = "https://fitmyfeat.invalid";

/**
 * A same-origin path for `?next=`. It must start with one `/`, contain no backslash or control
 * character, and not point back at a public auth page. Anything else is ignored.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }
  if (/[\\\u0000-\u001f\u007f]/.test(value)) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(value, NEXT_BASE);
  } catch {
    return null;
  }
  if (url.origin !== NEXT_BASE || url.pathname === ROUTES.home || isPublicAuthPath(url.pathname)) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function signInPath(next: string | null | undefined): string {
  const path = safeNextPath(next);
  return path ? `${ROUTES.login}?next=${encodeURIComponent(path)}` : ROUTES.login;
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
