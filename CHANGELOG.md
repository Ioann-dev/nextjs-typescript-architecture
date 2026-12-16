# Changelog

All notable changes are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project intends to follow
[Semantic Versioning](https://semver.org/) once released.

## [1.0.0] - Unreleased

First complete version. It was built in six phases; the entries below are grouped by what changed
rather than by phase.

### Added

- **Application foundation:** Next.js App Router with strict TypeScript (including
  `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`), feature-oriented structure,
  typed and validated environment configuration (server-only and public), accessible application shell.
- **Design system:** semantic design tokens as CSS custom properties, light, dark and system themes
  without a flash of the wrong theme, and a component set (Button, Input, Textarea, Select, Checkbox,
  Badge, Card, Alert, Dialog, Tabs, Dropdown menu, Skeleton, Spinner, Empty state, Table) with a `/components` showcase.
- **Typed API layer:** a generic client with Zod response validation, structured errors, timeouts and
  cancellation; a demonstration REST API (`/api/tasks`) with search, filtering, sorting and pagination.
- **Data and state:** TanStack Query with typed keys, retry policy, invalidation and optimistic updates
  with rollback; React Hook Form with shared Zod schemas; URL-driven list state; a `/tasks` demonstration page.
- **Server-side rendering:** server prefetch with dehydration and hydration, request-scoped query clients,
  explicit static and dynamic rendering policies, route-level and global error boundaries.
- **Quality and testing:** 297 unit and integration tests with enforced coverage thresholds;
  a Playwright suite (Chromium, Firefox, WebKit) covering workflows, failure injection, request
  efficiency, security headers, CSP, XSS, responsive layouts and axe-core accessibility audits, including
  fixtures that prove the audit detects violations; architectural boundaries enforced by lint.
- **Security:** HTTP security headers and a baseline Content-Security-Policy, same-origin mutation guard,
  bounded streaming request bodies, uniform error responses, client-bundle leak scan, full-history secret scan,
  `SECURITY.md`.
- **Containers:** a multi-stage, digest-pinned, non-root Docker image with standalone output, a health
  endpoint, graceful shutdown, a hardened Compose profile and a 47-check container smoke test.
- **CI/CD:** GitHub Actions for quality checks, tests with coverage, production build, container
  verification, three-browser E2E, dependency audit, secret scan, dependency review and CodeQL
  (public repositories); a manual, disabled-by-default deployment workflow; Dependabot; workflow validation.
- **Documentation:** README with architecture diagrams, Architecture Decision Records, `CONTRIBUTING.md`,
  and reproducible measurement scripts.

### Changed

- The tasks table uses fixed column widths. Automatic sizing shifted the columns on every page or filter
  change (measured layout shift of about 0.012 per navigation).
- Task rows are memoised; dialogs are loaded lazily. `/tasks` initial JavaScript fell from 239.8 kB to
  about 198 kB and the list request on load was removed (local measurements, see the README).
- The Next.js image optimiser is disabled, since the app uses no images.

### Fixed

- Focus returned to `<body>` after closing a dialog that has no trigger; it is now restored to the opener
  (or to the results region when the opener no longer exists).
- Visually hidden table content widened the page on mobile because the scroll container was not positioned.
- Zod's `new Function()` probe produced Content-Security-Policy violations in the browser.
- Request bodies without a `Content-Length` were buffered completely before the size limit was checked.
- The container exited with code 143 on `docker stop` without finishing in-flight requests.

### Security

- Removed `Cross-Origin-Opener-Policy` after measuring a first-paint regression, and limited the full
  header set to documents and the API to avoid about 640 bytes of overhead per static asset.
- The container image excludes `sharp` and its LGPL-licensed libvips binaries.

### Known limitations

See "Known limitations" in the README. In short: the demo is unauthenticated with in-memory storage, the
Content-Security-Policy still permits inline scripts, and GitHub-hosted workflows have not yet run.
