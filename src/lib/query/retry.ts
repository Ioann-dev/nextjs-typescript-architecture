import { isApiError } from "@/lib/api";

export const MAX_QUERY_RETRIES = 2;

/**
 * Retry only transient failures (network, timeout, 408, 429, 5xx) and only a few
 * times. Client errors such as 404 or 422 will fail the same way again, and
 * invalid responses indicate a contract problem, so neither is retried.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false;
  return isApiError(error) ? error.retryable : false;
}

/** Exponential backoff capped at 4 seconds. */
export function retryDelay(attemptIndex: number): number {
  return Math.min(500 * 2 ** attemptIndex, 4000);
}
