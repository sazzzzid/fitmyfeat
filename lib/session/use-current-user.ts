"use client";

import { useQuery } from "@tanstack/react-query";
import { sessionKeys } from "@/lib/session/session.keys";
import { getCurrentUser } from "@/lib/session/session.fetchers";
import type { CurrentUser } from "@/lib/session/types";

/** The session cookie is HttpOnly, so the account is loaded from GET /auth/me. */
export function useCurrentUser(initialUser?: CurrentUser | null) {
  return useQuery({
    queryKey: sessionKeys.currentUser,
    queryFn: getCurrentUser,
    retry: false,
    refetchOnWindowFocus: true,
    initialData: initialUser ?? undefined,
  });
}
