import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const userKeys = {
  /** Prefix of every user query. */
  users: queryKeyRoots.users,
  usersList: (query = "", cursor = "") => [...queryKeyRoots.users, query.trim(), cursor] as const,
  ownerList: (query: string, cursor = "") => [...queryKeyRoots.users, "owners", query, cursor] as const,
  userProfile: (id: string) => [...queryKeyRoots.users, id] as const,
  userLogins: (id: string) => [...queryKeyRoots.users, id, "logins"] as const,
  userHistory: (id: string) => [...queryKeyRoots.users, id, "history"] as const,
  userSessions: (id: string) => [...queryKeyRoots.users, id, "sessions"] as const,
};
