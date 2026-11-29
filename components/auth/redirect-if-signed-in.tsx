"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadingBlock } from "@/components/layout/page-states";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/use-auth";
import { homePath, isStaffDisabled, leaveDisabledStaff } from "@/lib/auth/session";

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
    router.replace(homePath(user.data) ?? ROUTES.home);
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
