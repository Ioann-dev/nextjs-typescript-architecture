# 0002. Server prefetch for the first load, TanStack Query afterwards

**Status:** Accepted

## Context

The task list is server state: asynchronous, shared, and needs caching, de-duplication and
invalidation. Fetching it only in the browser shows a skeleton on every full load; fetching it
only on the server loses the client cache and makes every interaction a server round trip.

## Decision

- On a full load, reload or shared link, `/tasks` renders on the server. A request-scoped
  `QueryClient` (`React.cache()`) prefetches the first page by reading the store directly (not by
  calling our own HTTP API), and the result is dehydrated into the page and hydrated into the
  browser's `QueryClient`.
- The server prefetch and the client hook share the cache key and the `staleTime`
  (`cache-policy.ts`), so hydrated data counts as fresh and the page does not refetch on mount.
- After hydration the browser owns the data: TanStack Query fetches through the typed API client,
  with retries only for transient failures, invalidation after mutations, and an optimistic update
  (with rollback) for status changes. Create and delete are deliberately not optimistic, because the
  server decides ordering and pagination.
- Prefetch failure is silent by design: nothing is cached and the client fetches normally.

## Consequences

- Measured on the production build: no `/api/tasks` request on load, and task rows present in
  the first HTML. Data lives in two places (the server render and the client cache), so key and
  `staleTime` must stay in sync; a unit test covers hydration without a request.
- `/tasks` is rendered per request (dynamic). Static rendering is kept for the pages with no
  per-request data.
- There is no global store: server state is in the query cache, URL state in the URL, and
  transient UI state in components. Redux or Zustand would add nothing here.
