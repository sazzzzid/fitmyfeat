"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, signOut } from "@/lib/api/auth";
import { queryKeys } from "@/lib/api/query-keys";
import { clearSession, hasSession } from "@/lib/auth/session";
import { ROUTES } from "@/constants/routes";

function subscribeToSession(): () => void {
  return () => {};
}

/**
 * The token lives in localStorage, which the server cannot read.
 * The server snapshot is signed out so the first HTML matches.
 */
export function useHasSession(): boolean {
  return useSyncExternalStore(subscribeToSession, hasSession, () => false);
}

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: getCurrentUser,
    enabled: hasSession(),
    retry: false,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return function logout() {
    void signOut()
      .catch(() => undefined)
      .finally(() => {
        clearSession();
        queryClient.clear();
        router.replace(ROUTES.login);
      });
  };
}
