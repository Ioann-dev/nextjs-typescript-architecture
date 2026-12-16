# 0004. A baseline Content-Security-Policy instead of a nonce policy

**Status:** Accepted, with a documented weakness

## Context

The strongest CSP for a Next.js app uses a per-request nonce and `'strict-dynamic'`. A nonce must
be generated per request, so every page would have to be rendered per request. Hash-based policies
do not work either, because Next.js inlines page-specific payloads whose hash changes. This
application deliberately statically renders `/`, `/architecture` and `/components`.

## Decision

Ship a static baseline policy: same-origin defaults, `object-src 'none'`, `base-uri 'self'`,
`form-action 'self'`, `frame-ancestors 'none'`, and no `'unsafe-eval'`. It **allows inline scripts**
(`'unsafe-inline'`), so it does not stop an injected inline script. XSS is prevented at the source
instead: React escapes rendered text and no user content is injected as HTML.

Two related decisions made on evidence:

- Zod 4 probes for `new Function()`, which logged a CSP violation on every page that parsed a
  schema. The eval-based JIT is disabled in the browser (`z.config({ jitless })`), so the policy
  needs no `'unsafe-eval'`. An end-to-end test fails on any CSP violation.
- `Cross-Origin-Opener-Policy: same-origin` was implemented and then removed: an interleaved A/B
  measurement against the previous build showed it delayed first paint by about 24 ms (a
  browsing-context-group swap), and no other header had a measurable cost. The app opens no popups.

## Consequences

- Static rendering and its performance are preserved; the remaining weakness is documented, not hidden.
- Moving to nonces is the upgrade path if the static pages are given up; it would be a new ADR.
- Static assets receive only `nosniff`: the full header set added about 640 bytes per response.
