import { QueryClient } from "@tanstack/react-query";

import { retryDelay, shouldRetryQuery } from "@/lib/query/retry";

export const DEFAULT_STALE_TIME_MS = 30_000;

/**
 * Central defaults. Individual hooks override `staleTime` where data has
 * different freshness needs.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME_MS,
        gcTime: 5 * 60_000,
        retry: shouldRetryQuery,
        retryDelay,
        refetchOnWindowFocus: false,
      },
      // Mutations are not idempotent in general; never retry them automatically.
      mutations: { retry: false },
    },
  });
}
