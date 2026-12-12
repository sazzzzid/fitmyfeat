"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser, signOut } from "@/lib/api/auth";
import { queryKeys } from "@/lib/api/query-keys";
import { clearSession } from "@/lib/auth/session";
import { ROUTES } from "@/constants/routes";
import type { CurrentUser } from "@/types/auth";

/** The session cookie is HttpOnly, so the account is loaded from GET /auth/me. */
export function useCurrentUser(initialUser?: CurrentUser | null) {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: getCurrentUser,
    retry: false,
    refetchOnWindowFocus: true,
    initialData: initialUser ?? undefined,
  });
}

/**
 * A full page load after sign-out drops the client router cache too, so Back cannot replay a
 * dashboard page with the previous account. The server check then redirects to sign-in.
 */
export function useLogout() {
  const queryClient = useQueryClient();

  return function logout() {
    void signOut()
      .catch(() => undefined)
      .finally(() => {
        clearSession();
        queryClient.clear();
        window.location.replace(ROUTES.login);
      });
  };
}
