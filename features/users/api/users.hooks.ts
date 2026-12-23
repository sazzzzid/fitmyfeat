"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeyRoots } from "@/lib/api/query-key-roots";
import { shouldRefreshSession } from "@/lib/session/session";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { unverifyUser, updateUserRole, verifyUser } from "@/features/users/api/users.fetchers";
import { userKeys } from "@/features/users/api/users.keys";
import type { UserProfile } from "@/features/users/types/user";
import { gymOwnersQuery, userHistoryQuery, userLoginsQuery, userProfileQuery, userSessionsQuery, usersQuery } from "@/features/users/api/users.queries";

export function useGymOwners(search: string, cursor: string, enabled: boolean) {
  return useQuery({ ...gymOwnersQuery(search, cursor), enabled });
}

export function useUsers(search: string, cursor: string) {
  return useQuery(usersQuery(search, cursor));
}

export function useUserLogins(id: string) {
  return useInfiniteQuery(userLoginsQuery(id));
}

export function useUserHistory(id: string) {
  return useInfiniteQuery(userHistoryQuery(id));
}

export function useUserSessions(id: string) {
  return useQuery(userSessionsQuery(id));
}

export function useUserProfile(id: string, enabled: boolean) {
  return useQuery({ ...userProfileQuery(id), enabled });
}

// Mutation hooks. Each keeps the order the screen used.

/** Verifies or unverifies one user. Writes the profile, refreshes the lists without waiting, then calls `onSuccess`. */
export function useUserVerification(id: string, options: { onSuccess?: (saved: UserProfile) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (verify: boolean) => (verify ? verifyUser(id) : unverifyUser(id)),
    onSuccess: (saved) => {
      queryClient.setQueryData(userKeys.userProfile(id), saved);
      void queryClient.invalidateQueries({ queryKey: userKeys.users });
      options.onSuccess?.(saved);
    },
  });
}

/**
 * Changes a user's role. Awaits the user lists, calls `onSaved`, awaits the signed-in user when the change
 * affects them, then calls `onSuccess`.
 */
export function useUpdateUserRole(options: { onSaved?: () => void; onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  return useMutation({
    mutationFn: updateUserRole,
    onSuccess: async (_saved, body) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.users });
      options.onSaved?.();
      if (currentUser.data && shouldRefreshSession(currentUser.data, { email: body.email })) {
        await queryClient.invalidateQueries({ queryKey: queryKeyRoots.currentUser });
      }
      options.onSuccess?.();
    },
  });
}
