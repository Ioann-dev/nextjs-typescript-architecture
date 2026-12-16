# 0003. List state lives in the URL and is updated with the History API

**Status:** Accepted

## Context

Search, status filter, sort, page and page size should be shareable, bookmarkable and restorable
with Back/Forward. In the App Router, `router.push` is the obvious way to change the URL.

## Decision

Keep that state in the URL, parse it with one Zod schema shared by server and client (invalid
values fall back to defaults field by field), and update it with `window.history.pushState` /
`replaceState`, which Next.js integrates with `useSearchParams`.

- `pushState` for deliberate changes (page, filter, sort) so Back/Forward step through them.
- `replaceState` for transient or corrective changes (debounced search, clamping a page that no
  longer exists) so they do not flood the history.

## Consequences

- With the `/tasks` route dynamic, `router.push` triggers a server render per change before the
  URL commits: added latency, controls lagging behind the server, and the client cache bypassed. This was
  observed in tests (the browser never issued the expected API request). The History API avoids it.
- Returning to a visited view is served from the TanStack cache with no request (tested).
- A change to the URL outside Next's router is not visible to it unless made through the
  documented History API integration; the hook is the single place that does this.
