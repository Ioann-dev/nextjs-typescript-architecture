# nextjs-typescript-architecture

An independent technical reference for structuring a modern Next.js application: a modular,
feature-oriented layout, strict TypeScript, validated configuration, accessible UI and a
working test setup.

This is a portfolio repository, not a product. It contains no business logic, and all content
and configuration values are synthetic.

## Status

The project is built in phases. **Phases 1 to 5 (foundation, design system, typed API, forms and state,
server-side architecture and performance, and CI/CD with security hardening) are
complete.** Later phases are planned but not implemented.

| Phase | Scope                                             | State       |
| ----- | ------------------------------------------------- | ----------- |
| 1     | Foundation and architecture                       | Done        |
| 2     | Design system and reusable UI components          | Done        |
| 3     | Typed API integration, forms and state management | Done        |
| 4     | Server-side architecture, rendering, performance  | Done        |
| 5     | CI/CD, security hardening, reliability and QA     | Done        |
| 6     | Docker and final documentation                    | Not started |

## Technology stack

| Concern         | Choice                                           |
| --------------- | ------------------------------------------------ |
| Framework       | Next.js 16 (App Router, Turbopack)               |
| UI              | React 19                                         |
| Language        | TypeScript 5.9, `strict` plus additional checks  |
| Styling         | Tailwind CSS 4                                   |
| Validation      | Zod 4 (shared client/server schemas)             |
| Server state    | TanStack Query 5                                 |
| Forms           | React Hook Form with the Zod resolver            |
| Package manager | pnpm (lockfile committed)                        |
| Linting         | ESLint 9 (flat config, `eslint-config-next`)     |
| Formatting      | Prettier with the Tailwind class-sorting plugin  |
| Testing         | Vitest, React Testing Library, jest-dom, jsdom   |
| E2E and a11y    | Playwright (Chromium, Firefox, WebKit), axe-core |

## Getting started

Requirements: Node.js 22.12 or newer and pnpm 12.

```bash
pnpm install
cp .env.example .env.local   # optional: every variable has a default
pnpm dev                     # http://localhost:3000
```

### Scripts

| Script               | Purpose                                                                   |
| -------------------- | ------------------------------------------------------------------------- |
| `pnpm dev`           | Start the development server                                              |
| `pnpm build`         | Create a production build                                                 |
| `pnpm start`         | Serve the production build                                                |
| `pnpm lint`          | Run ESLint                                                                |
| `pnpm format`        | Format all files with Prettier                                            |
| `pnpm format:check`  | Verify formatting without writing                                         |
| `pnpm typecheck`     | Run the TypeScript compiler without emitting                              |
| `pnpm test`          | Run the unit and integration suite once                                   |
| `pnpm test:coverage` | Same, with coverage report and enforced thresholds                        |
| `pnpm check:bundle`  | Scan the production build for server-only content and source maps         |
| `pnpm check:leaks`   | Browser memory-leak probe against a running server (informational)        |
| `pnpm test:e2e`      | Playwright end-to-end and accessibility tests (builds and serves the app) |
| `pnpm measure`       | Load-behaviour measurement against a running server (see Performance)     |
| `pnpm test:watch`    | Run tests in watch mode                                                   |
| `pnpm verify`        | Lint, format check, typecheck, tests and build                            |

### Running every validation locally

```bash
pnpm install --frozen-lockfile        # exact, reproducible dependencies
pnpm lint                             # ESLint, including architectural boundary rules
pnpm format:check                     # Prettier
pnpm typecheck                        # strict TypeScript
pnpm test:coverage                    # unit + integration tests with coverage thresholds
pnpm build && pnpm check:bundle       # production build, then client-bundle leak scan
pnpm audit --audit-level=high         # dependency advisories
pnpm exec playwright install --with-deps chromium firefox webkit   # once
pnpm test:e2e                         # E2E, accessibility, security headers, responsive
```

`pnpm verify` runs lint, format, typecheck, tests and build in one go. The commands above are
the same ones CI runs. Node.js 24 is the version CI uses (`.nvmrc`); 22.12 or newer is required.

## Architecture

```text
src/
├── app/          Routing only: pages, layouts, states, and api/ Route Handlers
├── features/     Vertical slices (components, data, types) behind a public index.ts
│   ├── architecture/
│   ├── component-showcase/   Demos for the /components route
│   └── tasks/                Typed API, hooks, forms and UI for /tasks
├── components/
│   ├── layout/   Application shell: header, navigation, footer, skip link
│   ├── ui/       Design-system components, exported through ui/index.ts
│   └── theme/    Theme store and toggle
├── config/       Validated environment and static site configuration
├── lib/          Utilities: api/ (client + server helpers), query/ (TanStack setup)
└── test/         Shared test setup and stubs

e2e/              Playwright end-to-end, accessibility and responsive tests
scripts/          measure.mjs: browser load measurement
```

Dependency direction: `app` → `features` → `components` / `config` / `lib`. Features do not
import from one another, and lower layers never import from higher ones. Tests are colocated
with the code they cover.

### Server and Client Components

Components are Server Components by default. A component becomes a Client Component only when
it needs state, effects or browser APIs, and the boundary is kept as small as possible.

- `components/layout/primary-nav.tsx` is the only shell component marked `"use client"`. It
  needs `usePathname` and local open/closed state for the mobile menu. The surrounding header,
  footer and all pages remain server-rendered.
- `app/error.tsx` is a Client Component because Next.js requires it for error boundaries.
- Pages, `LayerList` and `BoundaryRules` are Server Components with no client JavaScript of
  their own.

### Configuration

Environment variables are validated with Zod and split by exposure:

- `config/env.server.ts` imports `server-only`, so importing it from a Client Component fails
  the build. It holds `APP_ENV` and `LOG_LEVEL`.
- `config/env.client.ts` holds `NEXT_PUBLIC_*` variables, which are inlined into the browser
  bundle. It reads each variable by its literal name because Next.js cannot inline a
  destructured or dynamic `process.env`.
- Both use `lib/parse-env.ts`, which reports every invalid variable in one error and never
  echoes the rejected values.

Invalid configuration fails fast at startup or build time rather than at first use.

### Accessibility

- Skip link, `main` landmark and a labelled `nav` landmark
- Current page exposed with `aria-current="page"`
- Mobile menu button exposes `aria-expanded` and `aria-controls` and closes on Escape
- Visible `:focus-visible` outlines, 44px minimum touch targets, reduced-motion support
- Light and dark colour schemes through CSS custom properties

These were checked through component tests and review only. No automated audit (for example
axe or Lighthouse) has been run; that belongs to Phase 4.

## Design system

Live reference: run the app and open `/components`.

**Tokens** live in `src/app/globals.css` as CSS custom properties and are exposed to Tailwind
through `@theme inline`, so components use names such as `bg-surface`, `text-muted` and
`border-danger` and never raw colours.

- **Colour:** semantic roles (background, surface, foreground, muted, border, accent and the
  success / warning / danger / info status pairs). Text-on-background pairs were checked for
  at least 4.5:1 contrast in both themes with a throwaway script; non-text control borders for
  3:1. There is no automated contrast check in the repository.
- **Type, spacing, radius, shadow:** a seven-step type scale with paired line heights, Tailwind's
  4px spacing base, three radii and three shadows. The system font stack avoids network fonts.
- **Focus:** one global `:focus-visible` ring token for every focusable element.
- **Motion:** a global `prefers-reduced-motion` rule shortens animations and transitions.
- **Themes:** light, dark and system. System is the absence of `data-theme` on `<html>` and is
  resolved by `prefers-color-scheme`. An explicit choice is stored in `localStorage` and applied
  by a small inline script in `<head>` before first paint, so there is no flash. Storage
  failures fall back to system.

### Component conventions

- Server Components by default. Only `Dialog`, `Tabs`, `DropdownMenu`, `ThemeToggle` and the
  interactive showcase demos are Client Components.
- Props extend the native element's props (`ComponentProps<"button">`) and add a small,
  explicit set of options (`variant`, `size`, `loading`). Variants are plain typed records of
  class names; there is no variant library.
- Form controls take a required `label` and optional `hint` / `error`. Ids and
  `aria-describedby` / `aria-invalid` wiring are generated in one place (`ui/field.tsx`).
- Composition over configuration: `Card`, `Table`, `Dialog` and `Tabs` are built from parts.
- Components are imported from `@/components/ui`.

### Accessibility decisions

- **Native first:** `button`, `input`, `select`, `textarea`, checkbox, radio group and `table`
  are used directly so browsers supply keyboard behaviour and semantics.
- **Radix UI** is used for Dialog, Tabs and Dropdown Menu. Focus trapping, focus return,
  Escape handling and roving tabindex are easy to get subtly wrong by hand, so this is the one
  place a dependency is justified. Radix components are unstyled and wrapped with design tokens.
- **Names required by types:** `Dialog` needs a `title`, `Table` a `caption`, controls a `label`.
- **Status, not just colour:** alerts carry a text prefix and use `role="alert"` for urgent
  variants and `role="status"` otherwise.
- **Loading:** `Button loading` is disabled, sets `aria-busy` and appends "loading" for screen
  readers. Skeletons are hidden from assistive technology.
- **Forms:** invalid submits focus the first invalid control and show a summary alert.

## API architecture

```text
Browser                                              Server
────────                                             ──────
TasksWorkspace ─► hooks (TanStack Query)
                    └► tasksApi ─► ApiClient ──────► app/api/tasks/**/route.ts
                         (Zod-validated)   fetch          └► shared Zod schemas
                                                          └► task-store (in-memory)
```

- **`features/tasks/schemas.ts`** is the single contract: entity, create/patch payloads and
  list query, all Zod schemas. It is browser-safe and imported by the client, the forms and
  the Route Handlers, so a rule is written once and enforced on both sides.
- **`lib/api/client.ts`** is a small generic client. Every call takes a Zod schema; the
  result type is inferred from it and the body is validated at runtime, so a drifting
  backend fails loudly as `invalid_response` instead of corrupting the UI.
- **`lib/api/errors.ts`**: every failure is an `ApiError` with a `kind` (`http`, `network`,
  `timeout`, `aborted`, `invalid_response`), optional `status`, `code` and `fieldErrors`, and a
  `retryable` flag. Timeouts and caller cancellation are distinguished from network failure.
- **Cancellation:** requests accept an `AbortSignal`; TanStack passes one and aborts it when a
  query is cancelled. A per-request timeout (10 s default) is merged with it.
- **Base URL** comes from `NEXT_PUBLIC_API_BASE_URL` (default `/api`, same origin).
- **Server-only code** (`lib/api/server/*`, `features/tasks/server/*`) imports `server-only`,
  so importing it from a Client Component fails the build. `lib/api/client.ts`, the schemas
  and the hooks contain no server code.

### Endpoints

| Method | Path             | Success                                            | Errors                                                                                  |
| ------ | ---------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| GET    | `/api/tasks`     | 200 `{ items, page, pageSize, total, totalPages }` | none: invalid params fall back to defaults                                              |
| POST   | `/api/tasks`     | 201 task                                           | 400 invalid JSON, 409 store full, 413 too large, 415 wrong content type, 422 validation |
| GET    | `/api/tasks/:id` | 200 task                                           | 404                                                                                     |
| PATCH  | `/api/tasks/:id` | 200 task                                           | 400, 404, 413, 415, 422 (empty patch is rejected)                                       |
| DELETE | `/api/tasks/:id` | 204                                                | 404                                                                                     |

List query parameters: `q` (search title and description), `status` (`all`, `todo`,
`in_progress`, `done`), `sort` (`createdAt`, `title`, `priority`, `status`), `order`
(`asc`, `desc`), `page`, `pageSize` (5, 10 or 20). An out-of-range `page` is clamped to the
last page. All responses are `Cache-Control: no-store`. Errors share one shape:
`{ "error": { "code", "message", "fieldErrors"? } }`.

### Demo storage limitations

Tasks live in an in-memory `Map` on the server process (`features/tasks/server/task-store.ts`),
seeded with 18 synthetic tasks and capped at 200.

- Data is lost on restart or redeploy, and each serverless instance would hold its own copy.
- There is no authentication, ownership, rate limiting or concurrency control.
- It is **not production-ready persistence**. It exists so the front-end architecture can be
  shown without external services. Replace the store module to use a real database.

## Rendering strategy

| Route                               | Strategy                            | Why                                            |
| ----------------------------------- | ----------------------------------- | ---------------------------------------------- |
| `/`, `/architecture`, `/components` | Static (`force-static`)             | No per-request data; prerendered at build time |
| `/tasks`                            | Dynamic (`force-dynamic`), streamed | Depends on the URL and on mutable data         |
| `/api/tasks`, `/api/tasks/[id]`     | Dynamic, `Cache-Control: no-store`  | Mutable data must never be served from a cache |

Every route states its strategy explicitly rather than relying on inference, so a later change
(for example reading a header in a static page) cannot silently alter caching.

## Server prefetch, hydration and caching

```text
request /tasks?status=done
  └─ Server Component (page)
       ├─ shell streams immediately (heading, notice)
       └─ <Suspense fallback=skeleton>
            └─ TasksData (async)
                 1. parse searchParams with the same Zod schema the client uses
                 2. request-scoped QueryClient (React cache())
                 3. prefetchQuery(taskKeys.list(query)) → reads the store directly
                 4. <HydrationBoundary state={dehydrate(client)}>
                      └─ TasksWorkspace (client) renders rows in the first HTML
```

1. **Prefetch.** The server reads the store directly rather than calling its own HTTP API, which
   avoids a pointless network hop. The cache key and result shape match the client's, so hydrated
   data is indistinguishable from fetched data.
2. **Request-scoped clients.** `getQueryClient` wraps `createQueryClient` in React `cache()`: one
   client per request, never shared between requests. The browser creates its own in
   `QueryProvider`.
3. **No duplicate request.** `staleTime` is a shared constant (`cache-policy.ts`) used by both
   sides, so hydrated data counts as fresh and the page does not refetch on mount. Verified in a
   unit test and in a real browser (0 `/api/tasks` requests on load).
4. **Graceful failure.** `prefetchQuery` never throws. If the server fetch fails nothing is cached
   or dehydrated, and the client fetches through the normal path and shows its own error state.
5. **After hydration, the client owns the data.** Filter, sort and page changes update the URL
   with the native History API (which Next.js syncs with `useSearchParams`) and fetch through the
   API client. `router.push` was deliberately not used: on a dynamic route it triggers a server
   render per change, adding latency and bypassing the client cache. Back/Forward step through
   list states; typing in search uses `replaceState` so it does not flood history.
6. **No stale data after mutations.** Mutations invalidate all task queries (`taskKeys.all`).
   API responses are `no-store`. A reload or shared link re-renders `/tasks` on the server, so
   it always starts from current data. Next's Router Cache does not retain dynamic pages by
   default, so navigating away and back also renders fresh.
7. **Boundaries.** A `Suspense` boundary streams the shell before data resolves. `app/tasks/error.tsx`
   is a route-level boundary whose retry refreshes the server render _and_ resets the boundary;
   `app/global-error.tsx` covers failures in the root layout.

### Client caching policy

- **Freshness:** a global 30 s `staleTime`, 15 s for lists. Window-focus refetch is off, since
  the demo data only changes through this UI.
- **Deduplication:** identical concurrent queries share one request. Each combination of search,
  filter, sort and page has its own key; the previous page stays visible while the next loads.
- **Retries:** at most twice with exponential backoff, only for transient failures (network,
  timeout, 408, 429, 5xx). 4xx and invalid responses fail at once. Mutations are never retried.
- **Invalidation and optimistic updates:** create and delete invalidate every task query, since
  they change totals and page contents. Status changes are optimistic: cached lists are patched at
  once and restored from a snapshot if the server rejects, then refetched either way.
- **Failure states:** a failed first load shows a blocking error with retry. A failed refresh
  with data on screen keeps the last results and shows a warning with retry.

There is no second copy of server data in a global store.

## State ownership

| State                                  | Lives in                        | Why                                                           |
| -------------------------------------- | ------------------------------- | ------------------------------------------------------------- |
| Search, status, sort, page, page size  | URL search params (History API) | Shareable, bookmarkable, restored by Back/Forward and reload  |
| Tasks and mutation status              | TanStack Query                  | Asynchronous, shared, cacheable, needs invalidation           |
| Open dialog, notice, search keystrokes | Local React state               | Transient, owned by one component tree, meaningless elsewhere |
| Form field values and errors           | React Hook Form                 | Isolated per form; avoids re-rendering the whole workspace    |
| Colour theme                           | `localStorage` + `data-theme`   | A user preference that must apply before first paint          |

Redux and Zustand are intentionally absent: nothing here is both client-owned and shared
across distant components. Search input is the one subtle case: the box holds the draft while
typing and only the settled, debounced value (300 ms) is written to the URL, so there is one
request per pause rather than one per keystroke.

## Forms and validation

`TaskForm` uses React Hook Form with `zodResolver(taskInputSchema)`, the same schema the Route
Handlers use. The server validates every mutation again regardless of the client.

- Field messages appear under each control and are linked with `aria-describedby`.
- An invalid submit focuses the first invalid field. Validation also runs on blur once a field
  is touched.
- A `422` response's `fieldErrors` are mapped onto the matching inputs and focus moves to the
  first one. Errors that are not field-specific appear in an alert. Unexpected errors show a
  generic message and never leak internals.
- While submitting, the button is disabled, `aria-busy` is set and Cancel is disabled, so a
  second submission is impossible by click or by pressing Enter.
- Dialogs are controlled, so focus is returned to the opener explicitly
  (`useReturnFocus`); if the opener was removed (a deleted row) focus moves to the results
  region instead of falling back to `<body>`.
- Outcomes are announced through a persistent `aria-live` region.

## Security

This project is an unauthenticated demo with in-memory storage. The measures below are real, but
**it is not production-grade security** and must not be deployed with real data as it stands.
The vulnerability reporting process is in [SECURITY.md](SECURITY.md).

### HTTP security headers

Set in `next.config.ts` from a pure, unit-tested module (`src/config/security-headers.ts`).

| Header                                   | Purpose                                                              |
| ---------------------------------------- | -------------------------------------------------------------------- |
| `Content-Security-Policy` (production)   | Baseline policy, see below                                           |
| `Strict-Transport-Security` (production) | Pin HTTPS; ignored over plain HTTP, so harmless on localhost         |
| `X-Content-Type-Options: nosniff`        | Never execute a mislabelled response as script or style (all assets) |
| `X-Frame-Options: DENY`                  | Clickjacking (also `frame-ancestors 'none'` in the CSP)              |
| `Referrer-Policy`                        | `strict-origin-when-cross-origin`                                    |
| `Permissions-Policy`                     | Camera, microphone, geolocation, payment, USB disabled               |
| `Cross-Origin-Resource-Policy`           | `same-origin`: other sites cannot embed responses                    |
| `X-Powered-By` removed                   | No framework banner                                                  |

Static assets (`/_next/static/*`) receive only `nosniff`. Sending the full set on every script and
stylesheet added about 640 bytes per response (5 to 8 kB per page load) for no benefit.

**Content-Security-Policy and Next.js.** The policy restricts `default-src`, `connect-src`,
`img-src` and `font-src` to the same origin (plus the API origin if it is configured elsewhere),
and sets `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and `frame-ancestors 'none'`.
It **does allow inline scripts** (`'unsafe-inline'`), so it would not stop an injected inline
script. A strict, nonce-based policy needs a new nonce per request, which forces every page to
render per request and would undo the static rendering of `/`, `/architecture` and `/components`;
hash-based policies do not work because Next.js inlines page-specific payloads. This is a deliberate
trade-off: the primary XSS defence is that React escapes all rendered text and the app never
injects user content as HTML. Moving to nonces is the upgrade path if static pages are given up.
The policy contains no `'unsafe-eval'`, which required one fix: Zod 4 probes for `new Function()`
and logged a CSP violation on every page that parsed a schema, so the JIT is disabled in the
browser only (`src/lib/zod-config.ts`). An E2E test fails on any CSP violation or console error.

**Deliberately not set: `Cross-Origin-Opener-Policy`.** It was implemented and then removed
after a same-machine A/B measurement showed it delayed first contentful paint by about 24 ms
(headless Chromium, cold navigation), with every other header costing nothing measurable. This
app opens no popups and uses no opener or cross-origin-isolation APIs. Add it if that changes.

### API hardening

- Every body is validated with the same Zod schemas the forms use; unknown fields are stripped,
  so clients cannot set `id`, `createdAt` or `updatedAt` (mass assignment), and prototype-pollution
  payloads are ignored. All of this is covered by tests.
- Status codes: 400 malformed JSON, 403 cross-site mutation, 404, 409 store full, 413 too large,
  415 wrong content type, 422 validation (with per-field messages), 500 unexpected.
- Bodies are limited to 10 kB and rejected on the declared `Content-Length` before being read.
  List queries are bounded (search 100 characters, page sizes 5/10/20, page at most 10,000).
- Mutations carrying a cross-site `Sec-Fetch-Site` or a foreign `Origin` are refused. The API has no
  cookies or sessions and requires a JSON content type (forcing a CORS preflight), so this is defence
  in depth. Behind a reverse proxy the `Host` the app sees must match the public origin.
- Unexpected exceptions become a uniform JSON 500 with a generic message; details are logged on
  the server only. A test confirms an error message containing a "password" does not reach the response.
- IDs are matched against `^[\w-]{1,64}$`, and responses are `no-store`.

### Data exposure and configuration

- Server configuration lives in a `server-only` module, so importing it from a Client Component
  fails the build. `pnpm check:bundle` additionally scans the built client assets and fails if
  server env var names, the in-memory store, seed data, or any source map appear; it is proven to
  fail on injected leaks and runs in CI.
- Only `NEXT_PUBLIC_*` values are inlined into the browser, and they are validated.
  `.env`, `.env.*` (except `.env.example`), keys and certificates are git-ignored; `.env.example`
  holds synthetic values only. A scan of the tracked files found no credentials.
- The one `dangerouslySetInnerHTML` renders a constant theme-initialisation script, never user data.
  A browser test stores markup in a task title and verifies it is displayed as text and never runs.
- `LOG_LEVEL` is validated server configuration that nothing currently reads; it is kept as an
  example of typed server config.

### Supply chain

- Lockfile is committed and installed with `--frozen-lockfile` everywhere. Third-party GitHub
  Actions are pinned to full commit SHAs. Dependabot proposes npm and Actions updates weekly.
- CI runs `pnpm audit --audit-level=high`, GitHub dependency review on pull requests, and CodeQL.
  At the time of writing `pnpm audit` reported no known vulnerabilities.

### Known gaps

No authentication or authorisation, no rate limiting, no persistent or shared storage, no audit
logging, no CSRF tokens (not needed without cookies), an inline-script-permitting CSP, and no HSTS
preload. Anyone who can reach the server can read and change every task.

## Continuous integration

| Workflow       | Trigger                       | What it does                                                                   |
| -------------- | ----------------------------- | ------------------------------------------------------------------------------ |
| `ci.yml`       | push to `main`, pull requests | lint, format, types; tests with coverage; build + bundle scan; E2E per browser |
| `security.yml` | PRs, `main`, weekly           | `pnpm audit`, dependency review (PRs), CodeQL                                  |
| `deploy.yml`   | manual only                   | reuses `ci.yml`, builds a release artifact; the deploy job is disabled         |

Design points:

- **Reproducible:** Node from `.nvmrc`, pnpm version taken from `packageManager`, lockfile installed with
  `--frozen-lockfile`, pnpm store and Playwright browsers cached, `.next/cache` cached per source hash.
- **Least privilege:** every workflow defaults to `contents: read`; only the CodeQL job also gets
  `security-events: write`. Actions are pinned by SHA.
- **Controlled:** one run per ref (pull-request runs are cancelled when superseded, `main` runs are not),
  a timeout on every job, and `fail-fast: false` so a failing browser does not hide the others.
- **Diagnosable:** E2E failures upload the Playwright report, traces and screenshots; the coverage
  report is always uploaded.
- **Gates:** coverage thresholds, the bundle scan, the audit and the architectural lint rules all
  fail the build.

**What was and was not verified.** The workflows have **not been run on GitHub**: no remote exists for
this work and nothing has been pushed. What was done instead: the YAML and its structure were checked
by a script (pins, permissions, timeouts, injection patterns), every pinned SHA was confirmed to
exist upstream, and the exact CI commands were run for all three browsers in a clean Linux
container (Debian, Node 24, fresh `pnpm install --frozen-lockfile`, `playwright install --with-deps`).
Differences from GitHub's runners (Ubuntu image, caching actions, permissions) are only
exercised once the workflows run there.

### Deployment (optional)

Nothing deploys automatically and no paid service is required. `deploy.yml` is started by hand from the
Actions tab, re-runs the CI checks, builds, and uploads a release artifact. Its `deploy` job is skipped
unless the repository variable `DEPLOY_ENABLED` is `true`, and when enabled it deliberately fails until
the placeholder step is replaced with a provider's deploy action. Use a protected `production`
environment with required reviewers. Remember the demo store is in-memory and unauthenticated (see
Security) before exposing it anywhere.

## Quality gates

- **Coverage** (`pnpm test:coverage`, V8): 96.1% statements, 92.3% branches, 92.7% functions and 96.3%
  lines at the time of writing, with enforced floors of 93 / 88 / 88 / 93. Excluded from the measure:
  tests and test helpers, barrel re-exports, route pages and layouts, the component showcase demos
  (covered by E2E) and `global-error.tsx`. Coverage shows which lines run, not whether assertions are
  meaningful; the new tests assert behaviour rather than rendering.
- **Architectural boundaries** are ESLint errors: `lib` depends on nothing above it, `config` and shared
  `components` never import features or routes, features never import routes or each other, and the
  tasks code may not import the `@/components/ui` barrel. All are proven to fire on a deliberate violation.
- **Dead code and duplication review:** an unused hook and API wrapper (`useTaskQuery`, `tasksApi.get`)
  were removed, and the patch-merge logic that existed on both server and client now lives in one tested
  function (`applyTaskPatch`). Remaining exports used only by their own file are types and constants.

## Testing

```bash
pnpm test
```

Tests are colocated with the code. They cover the API client (success, HTTP errors, invalid
responses, network failure, timeout, cancellation), Route Handlers (CRUD, validation, limits),
query and mutation behaviour (deduplication, caching, retries, invalidation, optimistic
rollback), forms, URL-synchronised search, filter, sort and pagination, plus configuration
parsing, utilities, component variants, Button loading and disabled behaviour, form-control labelling and error wiring,
dialog focus trap / Escape / focus return, tab and menu keyboard navigation, theme selection
and persistence, form validation, navigation configuration and in-page anchor integrity.
Workspace tests are integration tests: `fetch` is replaced by a function that calls the real
Route Handlers in-process (`src/test/api-fetch.ts`), and `next/navigation` by a small
observable stand-in (`src/test/navigation-mock.ts`). `server-only` is aliased to an empty
module and a few browser APIs missing from jsdom are shimmed in `src/test/setup.ts`; assertions on focus, keys and ARIA run against real DOM
behaviour. jsdom does not do layout, so responsive behaviour is not covered by the suite.

### End-to-end and accessibility tests

```bash
pnpm exec playwright install chromium firefox webkit   # once
pnpm test:e2e                                          # builds, serves and runs the suite
```

Playwright tests in `e2e/` run against the production build in Chromium, Firefox and WebKit.
They cover:

- **Rendering and hydration:** rows present in the server HTML, no duplicate list request on load,
  no hydration errors, fresh data after a reload.
- **Workflows:** URL state (search, filter, sort, pagination, Back/Forward, shared and malformed URLs),
  create, edit, delete, inline status changes, keyboard-only use and focus return.
- **Failure and recovery:** optimistic rollback observed in a real browser, failed create, delete and
  refresh, field-level server errors, slow responses, unknown routes.
- **Request efficiency:** exactly one list request per filter change, one per debounced search, none when
  returning to a cached view.
- **Security:** headers on pages, assets and the API, zero CSP violations and console errors across every
  page and interaction, markup in user input never executing, cross-site mutations refused, structured
  errors without stack traces.
- **Accessibility:** an axe-core audit (WCAG 2.0 to 2.2 A/AA) of every page, plus open dialogs, error
  states and the empty state, in light and dark; landmarks, one `h1`, and the skip link.
- **Responsive:** no horizontal page overflow at 375, 768 and 1280 px in both themes.

**The accessibility audit is itself tested.** `e2e/axe-detection.spec.ts` feeds the same audit helper
isolated HTML fixtures that each break one rule (missing alt text, unnamed button, unlabelled input,
low contrast, missing `lang`, empty link, invalid ARIA, disabled zoom) and asserts the expected rule is
reported, plus a correct fixture that must report nothing. A passing page audit therefore means
something. Automated audits find only a subset of accessibility problems and do not replace manual
testing with assistive technology.

The server store is shared, so each test creates and removes its own uniquely named data through the API.

### Browser matrix

| Browser  | Linux (CI configuration) | macOS (development machine) |
| -------- | ------------------------ | --------------------------- |
| Chromium | all tests                | all tests                   |
| WebKit   | all tests                | all tests except 4 (below)  |
| Firefox  | all tests                | **cannot start** (below)    |

- **Firefox on macOS.** Playwright's Firefox 162 build exits immediately with "Could not find profile
  folder", even when launched by hand with an empty default profile, a profile in `$HOME` or
  `MOZ_HEADLESS`. The bundle is complete, so this is that build failing on macOS 27.2.1, not the
  project's configuration. Firefox is exercised on Linux, which is also where CI runs it.
- **The 4 skipped WebKit tests** ("skip link is the first Tab stop", one per page) are skipped only on
  macOS: Safari and its WebKit build do not Tab to links unless the user enables it (Option+Tab). The
  Linux WebKit build does Tab to links and runs them. A portable test (focus the skip link, check it
  becomes visible, activate it, check focus moves to the content) runs in every browser and platform.

## Performance

Measured with `scripts/measure.mjs` (headless Chromium, production build served locally, cold
context per run, median of 11, link prefetch blocked so each route is measured on its own).
These are local, single-machine, indicative numbers, not production claims; millisecond-level
timings are within about one frame (16 ms) of noise.

| `/tasks`                                     | Before Phase 4 | After Phase 4 |
| -------------------------------------------- | -------------: | ------------: |
| Initial JavaScript (compressed)              |       239.8 kB |      197.7 kB |
| `/api/tasks` requests on load                |              1 |             0 |
| Task rows present in the DOM at              |          59 ms |         20 ms |
| Row re-renders on dialog open/close (5 rows) |       10 extra |             0 |

What changed, and why:

- **Server prefetch** removed the client request and puts rows in the first HTML.
- **Barrel imports.** `@/components/ui` re-exports client components (dialog, menu, tabs), so
  importing it pulled unused Radix code into `/tasks`. The tasks code now imports modules
  directly and an ESLint rule enforces it. This was the largest saving (about 32 kB).
- **Lazy dialogs.** The create/edit/delete dialogs, React Hook Form and its resolver load on first
  use through `next/dynamic` (about 10 kB). Loading the form lazily means the first open waits
  for one small chunk.
- **Memoised rows** with stable callbacks. A render-count test fails if rows re-render for
  unrelated state.

Not changed: `/`, `/architecture` and `/components` are unchanged within measurement noise
(`/` +1.1 kB, `/components` +2.7 kB after build re-chunking; not investigated further). First
paint did not improve and was within noise or slightly higher on `/tasks`, because the server now
does the data work before sending the list. Nothing here was measured on a real network or device.

The shared framework runtime (React and Next.js) is about 140 kB compressed on every route;
`next experimental-analyze` is the tool used to inspect module sizes.

### Verification after the security work

Header and validation changes can quietly cost performance, so Phase 4's numbers were re-checked by
building the committed Phase 4 code next to the current code and measuring both, interleaved, three
rounds each, on the same machine.

- **The first A/B showed a regression**: first paint on the static `/` page went from 24 ms to 52 ms
  with identical JavaScript. Stripping headers one at a time in the browser isolated
  `Cross-Origin-Opener-Policy` as the cause (about 24 ms); CSP, HSTS and CORP cost nothing measurable.
  It was removed (see Security).
- **JavaScript transfer grew 5 to 8 kB per route.** The application bundle analysis was unchanged;
  the extra bytes were 638 bytes of security headers on each of 8 to 13 script responses (the
  prediction matched the measurement to 0.1 kB). Static assets now receive only `nosniff`.
- **After both fixes, Phase 5 matches Phase 4**: first paint 24 / 32 / 32 to 36 ms and rows in the DOM at
  about 25 ms for `/`, `/components` and `/tasks`; `/tasks` initial JavaScript 198.2 kB against 197.7 kB; no
  list request on load. Local, single-machine numbers, not production claims.
- **Memory.** `pnpm check:leaks` repeats open/close dialog, filter, paginate and search 240 times and
  compares forced-GC snapshots: attached DOM elements (214) and event listeners (517) did not change.
  JS heap rose about 18%, with growth slowing as iterations increase (12.5% at 60, 18.3% at 240); the
  cause was not isolated, so this is reported as observed rather than as proven bounded. The raw node
  count growth seen in early runs was traced to Playwright's own `selectOption` handles: the same
  interaction driven from inside the page left it unchanged.
- **Cancellation and timeouts** are tested: an in-flight request is aborted when filters change or the
  page unmounts, a server that never answers surfaces a recoverable error after the client timeout, and
  the debounce timer is cleared on unmount.

## Engineering decisions

- **TypeScript 5.9 rather than 7.** `eslint-config-next` declares support for TypeScript below
  6.1, so the latest compatible release is pinned.
- **ESLint 9 rather than 10.** Several plugins bundled with `eslint-config-next` do not yet
  declare ESLint 10 support. ESLint 9 is marked as deprecated on npm; revisit once the plugins
  catch up.
- **Extra compiler strictness.** `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and
  `verbatimModuleSyntax` are enabled on top of `strict`.
- **No `clsx` or `tailwind-merge`.** A three-line `cn` helper is enough until conflicting
  utility classes need merging.
- **System font stack.** Avoids a build-time network dependency on a font host.
- **No styling library.** Components are Tailwind classes over semantic tokens; Radix supplies
  behaviour only for the three widgets whose accessibility is hard to hand-roll.

### Phase 3 decisions and trade-offs

- **TanStack Query over hand-written fetch effects.** Deduplication, cache keys, cancellation,
  retries and invalidation are the problem it solves; reimplementing them would be more code
  and more bugs. The cost is a dependency, scoped to the `/tasks` route.
- **Server prefetch for the first load, client ownership afterwards.** Rows arrive in the first
  HTML and no request is repeated, but the route is dynamic, so every full load costs a server
  render. Later interactions avoid the server entirely, at the price of the data living in two
  places (server render and client cache) that must share a key and `staleTime`.
- **React Hook Form plus Zod.** Uncontrolled inputs keep typing cheap, and sharing the schema
  removes client/server rule drift. Server validation remains the source of truth.
- **No client-side retry of mutations**, since create is not idempotent.
- **Optimistic updates only for status changes.** A filtered list may briefly show a row that
  no longer matches its filter until the refetch completes.
- **Demo API is not hardened.** There is no authentication or rate limiting by design.

### Phase 4 notes

- **Radix focus timing.** Radix moves focus between menu items in a `setTimeout`, one macrotask
  after the key press. Scripted input that sends the next key immediately acts on the previous
  item, which is what looked like a dropdown defect in the Phase 2 browser check. It is not
  reachable by a person; tests wait for the focused item between keys.
- **Dialogs without triggers** do not get Radix's focus restoration, so the workspace restores
  focus itself (`useReturnFocus`), falling back to the results region when the opener is gone.
- **Visually hidden content inside a scroll container** (`sr-only` is absolutely positioned)
  escapes its clipping unless the container is `position: relative`, which caused page-level
  horizontal overflow on mobile. The table wrapper is now `relative`.

### Phase 5 notes

- **Pinned actions over tags.** SHAs cannot be retargeted by an upstream tag move; Dependabot keeps them
  current. The cost is less readable workflow files (the version is in a comment).
- **Each E2E job builds the app.** Simple and isolated, at the price of three builds per run; the
  `.next/cache` cache reduces it. A shared build artifact is the optimisation if CI time matters.
- **Playwright's `use` callback** is named `provide` in the fixtures to avoid a false positive from React's
  hooks lint rule, rather than disabling the rule.
- **An unpinned tool was not run.** Ad-hoc checks (`knip`, a containerised `actionlint`) were not
  executed, so dead code and workflow syntax were checked with local scripts instead.

## Limitations

- Four pages and a small API exist to demonstrate structure, components and data flow.
- The Table component has no sorting or pagination, and there is no toast component.
- No container setup yet (planned for Phase 6).
- The demo store is in-memory only (see above). Two browser tabs share it; two server instances would not.
- GitHub Actions workflows have not run on GitHub; they were validated structurally and their commands run
  in a Linux container (see Continuous integration). Firefox cannot start on the macOS development
  machine and was verified on Linux only.
- No real-device, screen-reader or real-network testing, and no Lighthouse or Core Web Vitals
  field data.
- The in-memory store is single-process: `/tasks` server prefetch and the API see the same data
  only because they share one server instance.
- Security is a demonstration baseline, not production-grade: no authentication, no rate limiting, and a CSP that
  still permits inline scripts (see Security).
- JS heap grows slowly under repeated interaction (about 18% after 240 cycles, decelerating); the cause was not
  isolated.
- The `LOG_LEVEL` server variable is validated but not used by any code.

## Licence

No licence file has been added yet. Add one before accepting external contributions.
