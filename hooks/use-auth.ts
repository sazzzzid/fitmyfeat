"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getCurrentUser, signOut } from "@/lib/api/auth";
import { queryKeys } from "@/lib/api/query-keys";
import { clearSession } from "@/lib/auth/session";
import { ROUTES } from "@/constants/routes";

/** The session cookie is HttpOnly, so the account is loaded from GET /auth/me. */
export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: getCurrentUser,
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
