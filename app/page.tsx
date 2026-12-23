"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { useLogout } from "@/hooks/use-auth";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { isStatus } from "@/lib/api/client";
import { homePath, isLeavingDisabledStaff, isStaffDisabled, leaveDisabledStaff } from "@/lib/session/session";

export default function HomePage() {
  const router = useRouter();
  const logout = useLogout();
  const user = useCurrentUser();
  // The query cache sends a signed-out visitor to sign-in (lib/session/unauthorized.ts).
  const signedOut = user.isError && isStatus(user.error, 401);

  useEffect(() => {
    if (isLeavingDisabledStaff()) {
      return;
    }
    if (!user.data) {
      return;
    }
    if (isStaffDisabled(user.data)) {
      leaveDisabledStaff();
      return;
    }
    const path = homePath(user.data);
    if (path) {
      router.replace(path);
    }
  }, [router, user.data]);

  if (user.isPending || signedOut || (user.data && (isStaffDisabled(user.data) || homePath(user.data)))) {
    return (
      <div className="flex flex-1 items-center justify-center px-4">
        <LoadingBlock />
      </div>
    );
  }

  if (user.isError) {
    return (
      <div className="flex flex-1 items-center justify-center px-4">
        <ErrorBlock message="Unable to load your account." onRetry={() => void user.refetch()} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-xl font-semibold">No access yet</h1>
        <p className="text-sm text-muted-foreground">
          Your account does not have a page to open. Ask a Super Admin to assign permissions.
        </p>
        <Button type="button" variant="outline" onClick={logout}>
          Log out
        </Button>
      </div>
    </div>
  );
}
