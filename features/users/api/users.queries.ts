import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { getUserHistory, getUserLogins, getUserProfile, getUsers, getUserSessions, listGymOwners } from "@/features/users/api/users.fetchers";
import { userKeys } from "@/features/users/api/users.keys";

export function gymOwnersQuery(search: string, cursor: string) {
  return queryOptions({
    queryKey: userKeys.ownerList(search, cursor),
    queryFn: () => listGymOwners(search, cursor || undefined),
  });
}

export function usersQuery(search: string, cursor: string) {
  return queryOptions({
    queryKey: userKeys.usersList(search, cursor),
    queryFn: () => getUsers(search, cursor),
  });
}

export function userLoginsQuery(id: string) {
  return infiniteQueryOptions({
    queryKey: userKeys.userLogins(id),
    queryFn: ({ pageParam }) => getUserLogins(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function userHistoryQuery(id: string) {
  return infiniteQueryOptions({
    queryKey: userKeys.userHistory(id),
    queryFn: ({ pageParam }) => getUserHistory(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function userSessionsQuery(id: string) {
  return queryOptions({
    queryKey: userKeys.userSessions(id),
    queryFn: () => getUserSessions(id),
  });
}

export function userProfileQuery(id: string) {
  return queryOptions({
    queryKey: userKeys.userProfile(id),
    queryFn: () => getUserProfile(id),
  });
}
