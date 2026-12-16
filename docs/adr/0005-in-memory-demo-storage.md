# 0005. In-memory storage for the demonstration API

**Status:** Accepted

## Context

The repository demonstrates front-end architecture. It must run with no external service, no
credentials and no cost, and must be reproducible by anyone who clones it.

## Decision

The API stores tasks in a `Map` in the server process, seeded with synthetic data, behind a small
module (`features/tasks/server/task-store.ts`) that the Route Handlers and the server prefetch both
use. It is capped (200 tasks, 10 kB bodies, bounded query sizes) so it cannot grow without limit.

## Consequences

- Data is lost on restart and **is not shared between server instances**: running more than one
  replica would give each a different copy. There is no authentication, ownership or concurrency control.
- It is not production persistence, and the documentation says so wherever the storage is described.
- The store is isolated behind one module, so replacing it with a real data layer does not touch the
  routes' validation, the API client or the UI.
