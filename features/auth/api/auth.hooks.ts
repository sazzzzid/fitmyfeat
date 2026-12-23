"use client";

import { useQueryClient } from "@tanstack/react-query";
import { signOut } from "@/features/auth/api/auth.fetchers";
import { clearSession } from "@/lib/session/session";
import { ROUTES } from "@/constants/routes";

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
