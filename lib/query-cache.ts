import type { QueryClient } from "@tanstack/react-query";

export const QUERY_CACHE_KEY = "watchlist-cache";

/** Forget all cached data (memory + device), e.g. when switching accounts. */
export function clearQueryCache(queryClient: QueryClient) {
  queryClient.clear();
  try {
    localStorage.removeItem(QUERY_CACHE_KEY);
  } catch {
    // storage unavailable — nothing was persisted either
  }
}
