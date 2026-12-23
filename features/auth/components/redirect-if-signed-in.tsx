"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadingBlock } from "@/components/layout/page-states";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { safeNextPath } from "@/lib/session/flow";
import { homePath, isStaffDisabled, leaveDisabledStaff, markSessionBounce } from "@/lib/session/session";

/**
 * Uses only the browser's GET /auth/me. The server check never runs on these pages, so the
 * two checks cannot redirect against each other.
 */
export function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useCurrentUser();

  useEffect(() => {
    if (!user.data) {
      return;
    }
    if (isStaffDisabled(user.data)) {
      leaveDisabledStaff();
      return;
    }
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    markSessionBounce();
    router.replace(next ?? homePath(user.data) ?? ROUTES.home);
  }, [router, user.data]);

  if (user.isPending || user.data) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <LoadingBlock />
      </div>
    );
  }

  return children;
}
