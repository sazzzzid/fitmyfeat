"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { collectOutstanding, getOutstanding } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Switching tabs re-enables a query, which refetches it when stale. A short stale time reuses the cache instead.
 * Refresh and a saved expense invalidate `["gym-finance"]`, which refetches regardless.
 */
export const FINANCE_STALE_TIME = 60_000;

/** Outstanding members, one page per Load more. The overview and the dues tab share the empty search. */
export function useOutstanding(query: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.gymOutstandingQuery(query),
    queryFn: ({ pageParam }) => getOutstanding(query, pageParam),
    initialPageParam: "",
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled,
    staleTime: FINANCE_STALE_TIME,
  });
}

/**
 * Every outstanding member for one search, for a sort the server does not do. Each search has its own
 * key, so rows from two searches never mix, and leaving a search aborts its load through `signal`.
 */
export function useAllOutstanding(query: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.gymOutstandingAll(query),
    queryFn: ({ signal }) => collectOutstanding(query, signal),
    enabled,
    staleTime: FINANCE_STALE_TIME,
  });
}
