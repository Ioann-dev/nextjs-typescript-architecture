# nextjs-typescript-architecture

A production-minded **engineering reference** for a modern Next.js front end: a modular,
feature-oriented architecture, strict TypeScript, a typed API layer, server-side prefetching with
client-side caching, an accessible design system, container packaging, and a test and CI setup that
checks its own claims.

> **This is a reference and demonstration, not a production SaaS.** The demo API has no
> authentication, keeps its data in server memory, and has no rate limiting. The security measures
> described here are real and tested, but the application is **not** hardened for real data or an
> untrusted network. See [Security](#security) and [Known limitations](#known-limitations).

|                                                                                                  |                                                                           |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| ![Tasks page: typed API, URL-driven filters, server-prefetched list](docs/screenshots/tasks.png) | ![Tasks page in dark mode](docs/screenshots/tasks-dark.png)               |
| ![Validated create form with an accessible error state](docs/screenshots/tasks-dialog.png)       | ![Component showcase with design tokens](docs/screenshots/components.png) |

<p align="center">
  <img src="docs/screenshots/tasks-mobile.png" alt="Responsive tasks page on a phone: filters, and a table that scrolls inside its own region" width="300">
</p>

_All screenshots are real captures of the production Docker image using only the synthetic seed data
(`pnpm screenshots`)._

## Contents

- [What this demonstrates](#what-this-demonstrates)
- [Technology stack](#technology-stack)
- [Quick start](#quick-start) · [Docker quick start](#docker-quick-start)
- [Repository structure](#repository-structure)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Environment variables](#environment-variables)
- [Testing](#testing)
- [Accessibility and performance methodology](#accessibility-and-performance-methodology)
- [Security](#security)
- [Continuous integration](#continuous-integration)
- [Known limitations](#known-limitations)
- [Further reading](#further-reading) · [Third-party software](#third-party-software) · [Copyright](#copyright-and-licence)

## What this demonstrates

- **Architecture:** a feature-oriented structure with layer boundaries enforced by lint, not by convention
  ([ADR 0001](docs/adr/0001-feature-oriented-architecture.md)).
- **Server and client components:** Server Components by default, small client islands, `server-only`
  modules, and a build-time scan proving no server code reaches the browser bundle.
- **Typed end to end:** one set of Zod schemas validates forms, API inputs, and API _responses_ at runtime;
  an API client with structured errors, timeouts and cancellation.
- **Server state done deliberately:** server prefetch and hydration with request-scoped clients, a shared
  cache policy, retries only for transient failures, invalidation, and optimistic updates with rollback
  ([ADR 0002](docs/adr/0002-server-prefetch-client-ownership.md)).
- **Shareable state:** search, filter, sort and pagination live in the URL
  ([ADR 0003](docs/adr/0003-url-state-via-history-api.md)).
- **Accessible design system:** semantic tokens, light/dark/system themes without a flash, native-first
  components, and Radix primitives for overlays ([ADR 0006](docs/adr/0006-native-first-ui-with-radix-for-overlays.md)).
- **Security as engineering:** headers and a baseline CSP with their trade-offs written down
  ([ADR 0004](docs/adr/0004-csp-baseline-over-nonce.md)), bounded streaming request bodies, a same-origin
  mutation guard, uniform error responses, secret scanning of the full history.
- **A container that was actually tested:** non-root, read-only filesystem, health check, graceful shutdown,
  and a 47-check smoke test ([ADR 0007](docs/adr/0007-container-image-design.md)).
- **Tests that test themselves:** coverage thresholds, an accessibility audit that is proven to fail on
  intentionally broken fixtures, scans proven to fail on injected leaks, and performance claims backed by
  interleaved A/B measurements.

## Technology stack

| Concern          | Choice                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------- |
| Framework        | Next.js 16 (App Router, Turbopack), React 19                                           |
| Language         | TypeScript 5.9, `strict` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` |
| Styling          | Tailwind CSS 4 with CSS custom-property design tokens                                  |
| Validation       | Zod 4 (shared client/server schemas)                                                   |
| Server state     | TanStack Query 5                                                                       |
| Forms            | React Hook Form with the Zod resolver                                                  |
| Overlays         | Radix UI (Dialog, Tabs, Dropdown Menu); native elements elsewhere                      |
| Unit/integration | Vitest 5, React Testing Library, jest-dom, jsdom, V8 coverage                          |
| E2E and a11y     | Playwright (Chromium, Firefox, WebKit), axe-core                                       |
| Quality          | ESLint 9 (flat config), Prettier 3, architectural lint rules                           |
| Packaging        | pnpm 12 with a frozen lockfile, Docker (multi-stage, Node 24), Compose                 |
| CI               | GitHub Actions (SHA-pinned), Dependabot, CodeQL                                        |

TypeScript is held at 5.9 because `eslint-config-next` supports TypeScript below 6.1, and ESLint at 9
because several bundled plugins do not yet declare ESLint 10 support (ESLint 9 is flagged as deprecated on
npm; revisit when the plugins catch up).

## Quick start

Requirements: Node.js 22.12 or newer (CI and Docker use 24, see `.nvmrc`) and pnpm 12.

```bash
npm install --global pnpm@12.29.0         # or use Corepack
pnpm install --frozen-lockfile
cp .env.example .env.local                # optional: every variable has a default
pnpm dev                                  # http://localhost:3000
```

Production build, locally:

```bash
pnpm build && pnpm start                  # http://localhost:3000
```

### Scripts

| Script                                     | Purpose                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| `pnpm dev` / `build` / `start`             | Development server, production build, serve the build                           |
| `pnpm lint` / `format:check` / `typecheck` | ESLint (incl. boundary rules), Prettier, strict TypeScript                      |
| `pnpm test` / `test:coverage`              | Unit and integration tests; same with enforced coverage thresholds              |
| `pnpm test:e2e`                            | Playwright E2E, accessibility, security, responsive (builds and serves the app) |
| `pnpm check:bundle`                        | Fail if server-only content or source maps are in the client build              |
| `pnpm check:workflows`                     | Structural checks on the GitHub Actions workflows                               |
| `pnpm scan:secrets`                        | Secret and hygiene scan of publishable files and the full history               |
| `pnpm docker:build` / `docker:smoke`       | Build the image; build and verify it end to end                                 |
| `pnpm measure` / `check:leaks`             | Load-behaviour measurement; browser memory-leak probe                           |
| `pnpm screenshots`                         | Re-capture the README screenshots from a running instance                       |
| `pnpm verify`                              | Lint, format, typecheck, tests and build in one command                         |

## Docker quick start

```bash
docker compose up --build                 # then open http://localhost:3000
docker compose down                       # stop (the in-memory data is discarded)
```

Without Compose:

```bash
docker build -t nextjs-typescript-architecture .
docker run --rm -p 127.0.0.1:3000:3000 nextjs-typescript-architecture
```

To prove an image works, run the smoke test (needs Docker, curl and Node):

```bash
pnpm docker:smoke
```

It builds the image, runs it with the hardened profile (read-only root filesystem, all capabilities dropped,
`no-new-privileges`) and verifies, in 47 checks: the Docker health check and `GET /api/health`; every page, the
robots file, the icon and an immutable static asset; the image optimiser being disabled; security headers and
no CORS headers; the whole API lifecycle including 400/403/413/415/422; a chunked upload without
`Content-Length` being rejected; non-root execution (UID 10001); application files not writable by the app
user; no `sharp`/libvips, npm or `.env` files in the image; and **graceful shutdown with a request still in
flight** (it completes, the container exits 0).

Notes:

- **Data is not persistent.** Tasks live in the memory of the single server process and reset on restart.
- **Not suitable for multiple replicas.** Each instance has its own copy of the data, so a load balancer
  would show inconsistent results. Run one instance ([ADR 0005](docs/adr/0005-in-memory-demo-storage.md)).
- Compose binds the port to `127.0.0.1` because the demo has no authentication.
- `NEXT_PUBLIC_*` values are baked in at build time: pass them as build arguments (see `compose.yaml`).
- The image is about 370 MB, built from a digest-pinned `node:24-bookworm-slim`.

## Repository structure

```text
.
├── src/
│   ├── app/                 Routing only: pages, layouts, error and loading states, API Route Handlers
│   │   ├── api/             /api/tasks, /api/tasks/[id], /api/health
│   │   ├── tasks/           Server prefetch + hydration, route error boundary
│   │   ├── components/      Design-system showcase (static)
│   │   └── architecture/    Architecture overview (static)
│   ├── features/            Vertical slices behind a public index.ts
│   │   ├── tasks/           Schemas, API wrappers, query hooks, forms, table, server store and prefetch
│   │   ├── component-showcase/
│   │   └── architecture/
│   ├── components/
│   │   ├── ui/              Design-system components
│   │   ├── layout/          Application shell
│   │   └── theme/           Theme store and toggle
│   ├── config/              Validated environment, site config, security headers
│   ├── lib/                 api/ (client, errors, server helpers), query/, pure utilities
│   └── test/                Shared test setup, a route-backed fetch, a navigation mock
├── e2e/                     Playwright: workflows, failures, security, accessibility, responsive
├── docker/                  Container entrypoint with graceful shutdown (+ tests)
├── scripts/                 measure, check-bundles, check-leaks, investigate-heap, docker-smoke,
│                            scan-secrets, check-workflows, capture-screenshots
├── docs/                    Architecture Decision Records and screenshots
├── .github/                 Workflows (ci, security, deploy) and Dependabot
├── Dockerfile · compose.yaml · .dockerignore
└── CHANGELOG.md · CONTRIBUTING.md · SECURITY.md
```

## Architecture

### Layers

Dependencies point one way, and the lint configuration makes the arrows build errors
([ADR 0001](docs/adr/0001-feature-oriented-architecture.md)):

```mermaid
flowchart LR
  app["app/<br/>routes, API handlers"] --> features["features/<br/>vertical slices"]
  features --> components["components/<br/>design system, shell"]
  features --> lib["lib/<br/>api client, query, utils"]
  components --> lib
  config["config/<br/>env, headers, site"] --> lib
  features --> config
  app --> config
```

Features never import each other, `lib` imports nothing above it, and shared components never import features.

### Server and Client Component boundaries

Components are Server Components unless they need state, effects or browser APIs. The client code is a
set of small islands:

```mermaid
flowchart TB
  subgraph server["Server Components (default, no client JS of their own)"]
    layout["app/layout.tsx<br/>header, footer, skip link"]
    page["app/tasks/page.tsx<br/>static shell, Suspense"]
    data["TasksData (async)<br/>prefetch, dehydrate"]
  end
  subgraph client["Client Components (islands)"]
    nav["PrimaryNav"]
    theme["ThemeToggle"]
    provider["QueryProvider<br/>only on /tasks"]
    workspace["TasksWorkspace<br/>filters, table, pagination"]
    dialogs["Form and delete dialogs<br/>loaded on demand"]
  end
  layout --> nav
  layout --> theme
  page --> data
  data -->|"HydrationBoundary"| workspace
  provider --> workspace
  workspace -.->|"on first use"| dialogs
```

- `server-only` modules (configuration, the store, prefetch, API response helpers) fail the build if a
  Client Component imports them. `pnpm check:bundle` additionally scans the built client assets and fails on
  server env names, seed data, the store, or any source map.
- `QueryProvider` is mounted only by `/tasks`, so other routes ship no TanStack Query code.
- Dialogs, React Hook Form and its resolver are loaded with `next/dynamic` on first use.

### Rendering strategy

| Route                               | Strategy                            | Why                                            |
| ----------------------------------- | ----------------------------------- | ---------------------------------------------- |
| `/`, `/architecture`, `/components` | Static (`force-static`)             | No per-request data; prerendered at build time |
| `/tasks`                            | Dynamic (`force-dynamic`), streamed | Depends on the URL and on mutable data         |
| `/api/*`                            | Dynamic, `Cache-Control: no-store`  | Mutable data must never be served from a cache |

Each route states its strategy explicitly, so a later change cannot silently alter caching.

### API request and response flow

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant N as Next.js server
  participant S as Task store (in memory)
  Note over B,S: Full load, reload or shared link
  B->>N: GET /tasks?status=done
  N->>S: listTasks(query) via server prefetch
  S-->>N: page of tasks
  N-->>B: HTML containing the rows and the dehydrated cache
  Note over B: Hydrates. Data is fresh, so no list request is made
  Note over B,S: Interaction after hydration
  B->>B: history.pushState (the URL is the state)
  B->>N: GET /api/tasks?status=... (TanStack Query, AbortSignal)
  N->>N: guards, then Zod-validate the query
  N->>S: listTasks(query)
  S-->>N: result
  N-->>B: 200 JSON, no-store
  Note over B: Response validated by Zod, then rendered
  B->>N: PATCH /api/tasks/:id (UI already updated optimistically)
  N-->>B: 200 keeps the change, an error rolls it back
```

### Data fetching and state management

| State                                   | Lives in                      | Why                                                 |
| --------------------------------------- | ----------------------------- | --------------------------------------------------- |
| Search, status, sort, page, page size   | URL (History API)             | Shareable, bookmarkable, restored by Back/Forward   |
| Tasks and mutation status               | TanStack Query                | Asynchronous, shared, cacheable, needs invalidation |
| Open dialog, notices, search keystrokes | Local React state             | Transient and owned by one component tree           |
| Form values and errors                  | React Hook Form               | Isolated per form, cheap typing                     |
| Colour theme                            | `localStorage` + `data-theme` | A preference that must apply before first paint     |

There is no Redux or Zustand: nothing is both client-owned and shared across distant components.

- **Server prefetch:** `/tasks` parses `searchParams` with the same Zod schema as the client, prefetches the
  first page into a request-scoped `QueryClient` (React `cache()`), and dehydrates it. The server reads the
  store directly rather than calling its own HTTP API. If the prefetch fails, nothing is cached and the client
  fetches (and shows its own error state).
- **No duplicate request:** server and client share the cache key and `staleTime` (`cache-policy.ts`), so
  hydrated data is fresh on mount.
- **Caching:** 30 s default and 15 s for lists; window-focus refetch off (the demo data only changes through
  this UI); previous results stay on screen while the next page loads.
- **Retries:** at most twice with exponential backoff, only for network errors, timeouts, 408, 429 and 5xx.
  4xx responses and invalid payloads fail immediately; mutations are never retried.
- **Invalidation and optimistic updates:** create and delete invalidate every task query (they change totals
  and ordering). Status changes are optimistic, restored from a snapshot if the server rejects them.
- **Failure states:** a failed first load shows a blocking error with retry; a failed refresh keeps the last
  results visible with a warning and retry; cancellation and timeouts are handled in the client
  (10 s default timeout, `AbortSignal`).
- **Forms:** React Hook Form with the same Zod schema the server enforces. Invalid submits focus the first
  invalid field; server field errors are mapped onto the inputs; double submission is prevented; outcomes are
  announced through a live region; dialogs return focus to their opener.

### Design system

- **Tokens** live in `src/app/globals.css` as CSS custom properties exposed to Tailwind (`bg-surface`,
  `text-muted`, `border-danger`), never raw colours: semantic colour roles and status pairs, a seven-step type
  scale, a 4 px spacing base, radii, shadows, one focus-ring token, and `prefers-reduced-motion` support.
  Text-on-background pairs were checked for 4.5:1 contrast and control borders for 3:1 in both themes with a
  throwaway script; there is no contrast check in the repository beyond the axe audit.
- **Themes:** light, dark and system. System is the absence of `data-theme`; an explicit choice is stored in
  `localStorage` and applied by a small inline script before first paint (no flash). Storage failures fall back
  to system.
- **Components** (`/components` shows them live): Button (variants, sizes, loading), Input, Textarea, Select,
  Checkbox, Badge, Card, Alert, Dialog, Tabs, Dropdown menu, Skeleton, Spinner, Empty state, Table. Props extend
  the native element's props with a small typed set of options; variants are plain typed records, not a library.
- **Accessible by construction:** controls require a visible `label`, dialogs a `title`, tables a `caption`;
  alerts use `role="alert"` or `role="status"` and a text prefix so meaning never relies on colour; loading
  buttons set `aria-busy`; skeletons are hidden from assistive technology.

## API reference

The demonstration API is served by Next.js Route Handlers from the same origin. All responses are JSON and
`Cache-Control: no-store`.

| Method | Path             | Success                                            | Errors                                                 |
| ------ | ---------------- | -------------------------------------------------- | ------------------------------------------------------ |
| GET    | `/api/health`    | 200 `{ "status": "ok" }`                           | none                                                   |
| GET    | `/api/tasks`     | 200 `{ items, page, pageSize, total, totalPages }` | none: invalid parameters fall back to defaults         |
| POST   | `/api/tasks`     | 201 task                                           | 400, 403, 409, 413, 415, 422                           |
| GET    | `/api/tasks/:id` | 200 task                                           | 404                                                    |
| PATCH  | `/api/tasks/:id` | 200 task                                           | 400, 403, 404, 413, 415, 422 (empty patch is rejected) |
| DELETE | `/api/tasks/:id` | 204                                                | 403, 404                                               |

List parameters: `q` (searches title and description, up to 100 characters), `status`
(`all`, `todo`, `in_progress`, `done`), `sort` (`createdAt`, `title`, `priority`, `status`), `order` (`asc`, `desc`),
`page` (clamped to the last page), `pageSize` (5, 10 or 20).

Create a task:

```http
POST /api/tasks
Content-Type: application/json

{ "title": "Write the release notes", "description": "", "status": "todo", "priority": "medium" }
```

```http
HTTP/1.1 201 Created
{ "id": "…", "title": "Write the release notes", "description": "", "status": "todo",
  "priority": "medium", "createdAt": "2026-…", "updatedAt": "2026-…" }
```

Every error has one shape, and validation errors carry a message per field:

```json
{
  "error": {
    "code": "validation_error",
    "message": "The request contains invalid data.",
    "fieldErrors": { "title": "Title must be at least 3 characters." }
  }
}
```

| Status | Code                     | Meaning                                                           |
| ------ | ------------------------ | ----------------------------------------------------------------- |
| 400    | `invalid_json`           | The body is not valid JSON                                        |
| 403    | `cross_origin`           | A mutation with a cross-site `Sec-Fetch-Site` or foreign `Origin` |
| 404    | `not_found`              | Unknown or malformed id                                           |
| 409    | `limit_reached`          | The demo store holds its maximum of 200 tasks                     |
| 413    | `payload_too_large`      | Body over 10 kB, by declared length or while streaming            |
| 415    | `unsupported_media_type` | Content-Type is not `application/json`                            |
| 422    | `validation_error`       | Schema validation failed                                          |
| 500    | `internal_error`         | Unexpected error; the message is generic, details stay in the log |

Unknown fields are stripped, so clients cannot set `id`, `createdAt` or `updatedAt`.

## Environment variables

Copy `.env.example` to `.env.local` for local development. Everything has a default. Values are validated with
Zod at startup, and an invalid value fails fast with an error that names the variable but never echoes its value.

| Variable                   | Scope               | Default                           | Notes                                                                                                                             |
| -------------------------- | ------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ENV`                  | Server              | `development`                     | `development`, `test` or `production`. The prerendered home page reads it at **build** time, so in Docker it is a build argument. |
| `LOG_LEVEL`                | Server              | `info`                            | `debug`, `info`, `warn`, `error`. Validated; nothing reads it yet.                                                                |
| `NEXT_PUBLIC_SITE_NAME`    | Public, build time  | `Next.js TypeScript Architecture` | Inlined into the browser bundle. Never put secrets in `NEXT_PUBLIC_*`.                                                            |
| `NEXT_PUBLIC_SITE_URL`     | Public, build time  | `http://localhost:3000`           | Absolute URL; used for metadata.                                                                                                  |
| `NEXT_PUBLIC_API_BASE_URL` | Public, build time  | `/api`                            | A root-relative path or an absolute `http(s)` URL. An absolute API origin is added to the CSP `connect-src`.                      |
| `NEXT_OUTPUT`              | Build               | unset                             | `standalone` is set by the Dockerfile only.                                                                                       |
| `PORT`, `HOSTNAME`         | Runtime (Next)      | `3000`, `0.0.0.0` in the image    | Listening port and interface.                                                                                                     |
| `SHUTDOWN_TIMEOUT_MS`      | Runtime (container) | `10000`                           | How long graceful shutdown waits for in-flight requests.                                                                          |
| `E2E_BASE_URL`             | Tests               | unset                             | Run Playwright against an existing server (for example the container).                                                            |

Server configuration lives in a `server-only` module; only `NEXT_PUBLIC_*` values can reach the browser. `.env`
and `.env.*` (except `.env.example`) are git-ignored, and `.env.example` contains synthetic values only.

## Testing

```bash
pnpm test                 # unit + integration, once
pnpm test:coverage        # same, with coverage report in coverage/ and enforced thresholds
pnpm exec playwright install --with-deps chromium firefox webkit    # once
pnpm test:e2e             # builds, serves and tests the production build (all three browsers)
E2E_BASE_URL=http://127.0.0.1:3000 pnpm test:e2e --project=chromium # against a running container
```

**Unit and integration (297 tests, 46 files).** Components by role and name, keyboard behaviour, focus
management, form validation, the API client (success, HTTP errors, invalid responses, network failure,
timeout, cancellation), Route Handlers (CRUD, validation, limits, security), query behaviour (de-duplication,
caching, retries, invalidation, optimistic rollback), server prefetch and hydration, URL state, render
counts, the graceful-shutdown logic, and configuration. Workspace tests are integration tests: `fetch` is
replaced by a function that calls the real Route Handlers in process, and `next/navigation` by a small
observable stand-in. Coverage at the time of writing: **96.2% statements, 92.4% branches, 92.8% functions,
96.4% lines** (floors enforced at 93 / 88 / 88 / 93). Excluded from the measure: tests and helpers, barrel
re-exports, route pages and layouts, the showcase demos (covered by E2E) and `global-error.tsx`. Coverage shows
which lines run, not whether the assertions are meaningful.

**End to end (106 tests per browser).** Rendering and hydration (rows in the server HTML, no duplicate request,
no hydration errors); workflows and URL state; failure injection (optimistic rollback in a real browser, failed
create/delete/refresh, field-level server errors, slow responses); request efficiency (one request per filter
change, one per debounced search, none for a cached view); security (headers, zero CSP violations, markup never
executing, cross-site mutations refused); responsive overflow at 375, 768 and 1280 px in both themes; and
axe-core audits of every page, the open dialogs, the error and the empty states in light and dark.

**Tests of the tests.** `e2e/axe-detection.spec.ts` feeds the same audit helper isolated fixtures that each
break one rule (alt text, button name, label, contrast, `lang`, link name, ARIA value, viewport zoom) and asserts
the rule is reported, plus a correct fixture that must report nothing. The bundle scan, the workflow validator and
the boundary lint rules were each proven to fail on a deliberate violation.

**Browser matrix.**

| Browser  | Linux (the CI configuration) | macOS (development machine)    |
| -------- | ---------------------------- | ------------------------------ |
| Chromium | all tests                    | all tests                      |
| WebKit   | all tests                    | all tests except 4 (see below) |
| Firefox  | all tests                    | **cannot start** (see below)   |

- Playwright's Firefox 162 build exits with "Could not find profile folder" on the macOS 27.2 development machine
  even when launched by hand, so Firefox is exercised on Linux (also where CI runs it).
- The 4 skipped WebKit tests ("skip link is the first Tab stop", one per page) are skipped only on macOS, where
  WebKit does not Tab to links unless the user enables it (Option+Tab). Linux WebKit runs them. A portable test
  (focus the skip link, check it becomes visible, activate it, check focus moves to the content) runs everywhere.

## Accessibility and performance methodology

**Accessibility.** Native elements first, Radix for overlays; every interactive component has keyboard and
label tests; focus is managed explicitly where the library cannot (dialogs without a trigger); alerts announce
through live regions. Automated coverage is the axe-core audit (WCAG 2.0 to 2.2 A/AA) described above. Automated
audits find only a subset of problems; **no screen-reader, real-device or manual assistive-technology testing has
been done**, and no Lighthouse score is claimed.

**Performance.** Numbers come from scripts in this repository, so they can be reproduced and judged:

- `pnpm measure` (`scripts/measure.mjs`): headless Chromium against a production build, a cold context per run,
  the median of 11, with link prefetch blocked so each route is measured on its own cost.
- When comparing two versions, build both and measure them **interleaved on the same machine** (as was done for the
  security headers); numbers from different moments are not comparable on a shared machine.
- `pnpm check:leaks` and `scripts/investigate-heap.mjs`: repeated interactions with forced garbage collection.

All figures are local, single-machine and indicative, not production claims.

| `/tasks`                                     | Before server prefetch and splitting |  After |
| -------------------------------------------- | -----------------------------------: | -----: |
| Initial JavaScript (compressed)              |                             239.8 kB | 198 kB |
| `/api/tasks` requests on load                |                                    1 |      0 |
| Task rows present in the DOM at              |                                59 ms | ~25 ms |
| Row re-renders on dialog open/close (5 rows) |                             10 extra |      0 |

The savings: server prefetch removed the client request and put rows in the first HTML; importing UI modules
directly instead of through the barrel saved about 32 kB; lazy-loading the dialogs and the form library about 10 kB;
memoised rows stopped needless re-renders (a render-count test enforces it).

**Verifying that security work did not cost performance.** The committed previous build and the current build were
measured interleaved. The first comparison **found a regression**: first paint on a static page went from 24 ms to
about 52 ms with identical JavaScript. Stripping headers one at a time in the browser isolated
`Cross-Origin-Opener-Policy` (about 24 ms); it was removed, and static assets now carry only `nosniff` (the full
set added 638 bytes to each of 8 to 13 script responses). Afterwards the two builds matched.

**Layout stability.** A CLS probe found that the tasks table's automatic column sizing shifted its columns on
every page or filter change (80 of 80 navigations, about 0.012 each). The table now uses fixed column widths. The
remaining shifts reported are keyed rows moving to different positions in a reordered list.

**Memory.** Interaction cycles (filter, paginate, open and close dialogs, search) were run with forced GC before each
reading. The attached DOM and the event-listener count stay flat. JS heap rises by about 0.7 to 0.9 MB during the
first ~150 cycles and then **levels off** (an idle page does not grow at all; over 1,500 cycles it oscillated:
+865 KB at 500, +657 KB at 1000, +739 KB at 1500). That is bounded warm-up (caches, optimised code, browser
buffers), **not a confirmed leak**. Hypotheses checked: browser history entries (refuted: `replaceState` behaves
identically); layout-shift timeline entries (they appear in a snapshot diff, but halving them did not change the
curve). A heap-snapshot diff attributed only about 125 KB of the growth, to browser-internal objects; **the rest of
the plateau was not attributed**, so the cause is unresolved even though the behaviour is bounded. An earlier apparent DOM-node
leak was traced to Playwright's own element handles.

## Security

This is an unauthenticated demo with in-memory storage. The measures below are real and tested, but **it is not
production-grade security**, and it must not be deployed with real data as it stands. To report a vulnerability,
see [SECURITY.md](SECURITY.md).

**HTTP security headers** (`src/config/security-headers.ts`, unit tested, verified in the browser and in the
container). Documents and the API: `Content-Security-Policy` and `Strict-Transport-Security` (production),
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy`, `Cross-Origin-Resource-Policy: same-origin`, and no `X-Powered-By`. Static assets get only
`nosniff`.

**Content-Security-Policy trade-off.** Same-origin defaults, `object-src 'none'`, `base-uri 'self'`,
`form-action 'self'`, `frame-ancestors 'none'`, no `'unsafe-eval'`. It **allows inline scripts**, so it would not stop
an injected inline script. A nonce-based policy needs a new nonce on every request, which forces every page to render
per request and would undo the static rendering of three routes; hash-based policies do not work because Next.js inlines
page-specific payloads ([ADR 0004](docs/adr/0004-csp-baseline-over-nonce.md)). The primary XSS defence is that React
escapes rendered text and no user content is injected as HTML (an end-to-end test stores markup in a title and
checks it is displayed as text). Zod's eval-based JIT, which triggered CSP violations, is disabled in the browser.
`Cross-Origin-Opener-Policy` is deliberately omitted after it measurably delayed first paint.

**API hardening.** All input validated by shared Zod schemas on the server (unknown fields stripped, so no mass
assignment; prototype-pollution payloads ignored). Request bodies are limited to 10 kB, **enforced while streaming**,
so a chunked body without `Content-Length` or with a lying header is cut off instead of buffered. Mutations with a
cross-site `Sec-Fetch-Site` or a foreign `Origin` get 403 (defence in depth: there are no cookies, and the JSON content
type forces a CORS preflight). Unexpected exceptions become a uniform JSON 500 with a generic message, logged only on
the server. Search and page sizes are bounded; the store is capped at 200 tasks.

**Data exposure.** Server configuration is `server-only`; the build scan fails on server env names, seed data, the
store or source maps in the client bundle. Only `NEXT_PUBLIC_*` values reach the browser. No credentials exist in
the tracked files or in the Git history (scanned with `gitleaks` and with `scripts/scan-secrets.mjs`).

**Container.** Non-root (UID 10001), root-owned application files, read-only root filesystem with one tmpfs for
Next's cache, all capabilities dropped, `no-new-privileges`, localhost-only port binding, no npm in the runtime image,
the image optimiser and its native `sharp`/libvips binaries excluded, digest-pinned base image.

**Supply chain.** Frozen lockfile everywhere; third-party GitHub Actions pinned to full commit SHAs; Dependabot for
npm and Actions; `pnpm audit` (no known vulnerabilities at the time of writing); dependency review and CodeQL on
public repositories.

**Known gaps.** No authentication or authorisation, no rate limiting, no persistent or shared storage, no audit
logging, a CSP that permits inline scripts, no HSTS preload, no CSRF tokens (not needed without cookies), and
`LOG_LEVEL` is validated but unused. Anyone who can reach the server can read and change every task.

## Continuous integration

Three workflows in `.github/workflows/`:

```mermaid
flowchart LR
  trigger["push to main<br/>or pull request"] --> ci
  subgraph ci["ci.yml"]
    quality["quality<br/>lint, format, types,<br/>workflow checks"]
    test["test<br/>coverage thresholds"]
    build["build<br/>+ client bundle scan"]
    docker["docker<br/>build, smoke test"]
    e2e["e2e matrix<br/>chromium, firefox, webkit"]
  end
  trigger --> security
  subgraph security["security.yml"]
    audit["pnpm audit"]
    secrets["secret scan<br/>full history"]
    review["dependency review<br/>public repos, PRs"]
    codeql["CodeQL<br/>public repos"]
  end
  manual["manual dispatch"] --> deploy
  subgraph deploy["deploy.yml"]
    verify["reuses ci.yml"] --> package["build + smoke-test image,<br/>upload artifact"]
    package --> publish["deploy job<br/>DISABLED by default"]
  end
```

- **Reproducible:** Node from `.nvmrc`, pnpm from `packageManager`, `--frozen-lockfile`, cached pnpm store, Playwright
  browsers and `.next/cache`.
- **Least privilege:** every workflow defaults to `contents: read`; only CodeQL also gets `security-events: write`.
  Checkouts do not persist credentials. Actions are pinned to full commit SHAs.
- **Controlled:** one run per ref (pull-request runs are cancelled when superseded, `main` runs finish), a timeout
  on every job, `fail-fast: false` on the browser matrix.
- **Visibility-aware:** dependency review and CodeQL depend on GitHub features that are free only for public
  repositories, so they run there and are skipped, not failed, on private ones; CodeQL is also skipped for pull requests
  from forks, whose token cannot upload results.
- **Diagnosable:** failed E2E jobs upload the Playwright report, traces and screenshots; coverage is always uploaded.
- **Deployment is off.** `deploy.yml` only runs when started by hand, re-runs the CI checks, builds and smoke-tests the
  image, and uploads it as an artifact. Its `deploy` job is skipped unless the repository variable `DEPLOY_ENABLED` is
  `true`, and then deliberately fails until a provider's deploy step replaces the placeholder. Use a protected
  `production` environment with required reviewers.

**What has and has not been verified.** The workflows have **not run on GitHub**: nothing has been pushed. Verified
locally: the workflow files pass `pnpm check:workflows` (pins, permissions, concurrency, timeouts, credential
persistence, injection patterns; proven to fail on a bad workflow), every pinned SHA was confirmed to exist upstream, and
the same commands were run for all three browsers in a clean Linux container (Debian, Node 24, fresh install). The
container smoke test was run against the image the workflow builds. A dedicated `actionlint` run was not possible here.
Differences from GitHub-hosted runners (the Ubuntu image, the caching actions) are only exercised once the workflows run there.

## Known limitations

- **Demo storage:** in memory, per process, not persistent, not shared between instances, no authentication or
  rate limiting. The Docker image is for a single instance.
- **CSP** still permits inline scripts (see Security). No `Cross-Origin-Opener-Policy`.
- **GitHub-hosted CI has not run.** Dependabot, dependency review and CodeQL do nothing until the repository is on
  GitHub (and public, for the last two).
- **Firefox on macOS** cannot start (a Playwright build issue); Firefox is verified on Linux only.
- **Accessibility:** automated audits and keyboard tests only. No screen-reader, real-device or real-network testing,
  and no Lighthouse or field data.
- **Heap behaviour:** bounded but not fully explained (see Performance). Measurements are local and indicative.
- `LOG_LEVEL` is validated server configuration that nothing reads.
- A first-time open of a dialog waits for one small chunk (lazy loading).
- An optimistic status change can briefly show a row under a filter it no longer matches until the refetch completes.
- The Table component has no sorting of its own (sorting is a list control), and there is no toast component.
- TypeScript 5.9 and ESLint 9 are pinned for ecosystem compatibility (ESLint 9 is flagged deprecated on npm).

## Further reading

- [Architecture Decision Records](docs/adr/README.md): why things are the way they are
- [CHANGELOG](CHANGELOG.md) · [CONTRIBUTING](CONTRIBUTING.md) · [SECURITY](SECURITY.md)

## Third-party software

Dependencies are installed from npm under their own licences and are not copied into this repository; `pnpm licenses list`
prints them. Most are MIT, with ISC, Apache-2.0, BSD and 0BSD. Worth knowing:

- `axe-core` and `lightningcss` are MPL-2.0 (development and build tooling only).
- `caniuse-lite` carries CC-BY-4.0 attribution requirements; its data comes from [Can I Use](https://caniuse.com/). It is
  used at build time by the toolchain and is not part of the application bundle or the runtime image.
- `sharp` and its `libvips` binaries (Apache-2.0 and LGPL-3.0-or-later) are optional dependencies of Next.js. They are
  not used by this app and are excluded from the Docker image (verified by the smoke test), but they can be present in a
  local `node_modules`.

No third-party source files, fonts or images are included in this repository; the system font stack is used and the icon
is original.

## Copyright and licence

Copyright © 2026 Ioann Serediuk.

**No licence has been selected.** No `LICENSE` file has been added yet. Until the owner chooses one, default copyright
applies and others have no permission to copy, modify or redistribute the code. See [CONTRIBUTING](CONTRIBUTING.md).
