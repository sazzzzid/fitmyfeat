import { ApiError } from "@/lib/api/client";
import { signInPath, unauthorizedQueryAction } from "@/lib/auth/flow";
import { clearSession, isLeavingDisabledStaff } from "@/lib/auth/session";
import { isSessionDialogOpen, openSessionDialog } from "@/lib/auth/session-expiry";

/** Called by the query cache when a query fails. Only a 401 does anything. */
export function handleQueryError(error: unknown, hadData: boolean): void {
  if (typeof window === "undefined" || !(error instanceof ApiError)) {
    return;
  }
  const { pathname, search, hash } = window.location;
  const action = unauthorizedQueryAction({
    statusCode: error.statusCode,
    pathname,
    hadData,
    dialogOpen: isSessionDialogOpen(),
    leavingDisabledStaff: isLeavingDisabledStaff(),
  });
  if (action === "dialog") {
    openSessionDialog();
  }
  if (action === "redirect") {
    clearSession();
    window.location.assign(signInPath(`${pathname}${search}${hash}`));
  }
}
