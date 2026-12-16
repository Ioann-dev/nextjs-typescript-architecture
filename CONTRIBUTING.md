# Contributing

Thanks for taking an interest. This is an engineering reference and portfolio project, so the
bar is deliberately about clarity and verified quality rather than feature count.

> **Licence status:** this repository does not yet have a licence. Until the owner chooses one,
> please open an issue to discuss a change before investing time in a pull request, and do not
> assume contributions can be redistributed.

## Setup

Requirements: Node.js 22.12 or newer (`.nvmrc` pins 24, which CI uses) and pnpm 12.

```bash
pnpm install --frozen-lockfile
pnpm dev                          # http://localhost:3000
```

## Before you open a pull request

Run what CI runs. Everything must pass:

```bash
pnpm lint
pnpm format:check                 # `pnpm format` fixes it
pnpm typecheck
pnpm test:coverage                # also enforces the coverage thresholds
pnpm build && pnpm check:bundle
pnpm test:e2e                     # Playwright; install browsers once with
                                  #   pnpm exec playwright install --with-deps chromium firefox webkit
```

If you touched Docker or the runtime, also run `pnpm docker:smoke`. If you touched workflows, run
`pnpm check:workflows`.

## Conventions

- **TypeScript is strict.** No `any`, no unsafe assertions, no disabled lint rules. Fix the cause.
- **Respect the layers.** `app -> features -> components -> lib`; features never import each other. The
  lint rules enforce this (see [ADR 0001](docs/adr/0001-feature-oriented-architecture.md)).
- **Server Components by default.** Add `"use client"` only for state, effects or browser APIs, and keep
  the client boundary small. Server-only modules import `server-only`.
- **Reuse the design system** and its semantic tokens; do not add raw colours or duplicate primitives.
- **Validate at the boundary** with the shared Zod schemas, and on the server for every mutation.
- **Tests assert behaviour, not rendering.** Prefer queries by role and name. Do not weaken or delete an
  assertion to make a change pass; explain why in the pull request if one is genuinely wrong.
- **Accessibility is a requirement.** New interactive UI needs keyboard and label coverage, and the axe
  audits must stay clean.
- **No new dependency without a reason** stated in the pull request (what it replaces and its cost).
- **Measure performance claims** with `pnpm measure` or `scripts/investigate-heap.mjs`, and state the
  method and its limits.

## Commit messages

Short imperative summaries with a type prefix, matching the existing history:
`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`. Explain the _why_ in the body when it is not obvious.

## Reporting problems

Bugs and ideas: open an issue with steps to reproduce. **Security issues: do not use public issues.** Follow
[SECURITY.md](SECURITY.md).

## Architecture decisions

If a change alters a significant decision, add or supersede an
[Architecture Decision Record](docs/adr/README.md) in the same pull request.
