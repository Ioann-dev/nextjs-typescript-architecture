# 0007. Container image: opt-in standalone output, hardened runtime

**Status:** Accepted

## Context

The app should run in a reproducible, minimal, unprivileged container, while CI and the end-to-end
tests keep using `next start`, which is not meant to serve a standalone build.

## Decision

- Standalone output is **opt-in** (`NEXT_OUTPUT=standalone`, set only by the Dockerfile).
- Multi-stage build on a digest-pinned `node:24-bookworm-slim`: dependencies from the frozen lockfile,
  build, then a runtime stage that contains only the traced files. npm and corepack are removed from the
  runtime image. It runs as UID 10001; application files are root-owned and not writable by the app user.
- `NEXT_PUBLIC_*` values are build arguments (they are inlined into the browser bundle); server variables are
  read at runtime. The prerendered home page reads `APP_ENV` during the build, so that one is a build argument too.
- The image optimiser is disabled (the app uses no `next/image`) and `sharp`/libvips are excluded from tracing,
  keeping an LGPL-licensed native library out of the image.
- A small entrypoint takes over signal handling. Next's own handler exits with code 143 without draining
  requests; this one stops accepting connections, lets in-flight requests finish, closes idle keep-alive
  connections and exits 0 (with a timeout fallback). A test uploads slowly during `docker stop`.
- The runtime is hardened in Compose and in CI: read-only root filesystem, one tmpfs for Next's cache,
  all capabilities dropped, `no-new-privileges`, bound to localhost.

## Consequences

- The container smoke test (`pnpm docker:smoke`) checks health, pages, headers, the API lifecycle,
  oversized bodies, non-root execution, filesystem immutability, absence of build tooling and graceful shutdown.
  It found two real problems during development: libvips shipped despite `images.unoptimized`, and an
  unhandled rejection from Next's image route on a read-only filesystem.
- The in-memory store makes multiple replicas inconsistent (ADR 0005); the image is for a single instance.
