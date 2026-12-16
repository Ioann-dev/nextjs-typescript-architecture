# Production image for the Next.js application.
#
#   docker build -t nextjs-typescript-architecture .
#   docker run --rm -p 3000:3000 nextjs-typescript-architecture
#
# Three stages keep the final image small and free of build tooling:
#   deps   : installs dependencies from the lockfile (cached separately from the source)
#   build  : compiles the app into Next.js "standalone" output
#   runner : minimal runtime with only the traced files, running as an unprivileged user

# Pinned by digest for reproducible builds. Update deliberately (Dependabot can propose it).
ARG NODE_IMAGE=node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8
# Must match "packageManager" in package.json.
ARG PNPM_VERSION=12.29.0

# ---------------------------------------------------------------- deps
FROM ${NODE_IMAGE} AS deps
ARG PNPM_VERSION
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global "pnpm@${PNPM_VERSION}"
WORKDIR /app
# Only the manifests, so this layer is reused until dependencies change.
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,target=/pnpm-store \
    pnpm install --frozen-lockfile --store-dir /pnpm-store

# ---------------------------------------------------------------- build
FROM deps AS build
# NEXT_PUBLIC_* values are inlined into the browser bundle at build time, so they are
# build arguments, not runtime variables. Defaults match .env.example.
ARG NEXT_PUBLIC_SITE_NAME="Next.js TypeScript Architecture"
ARG NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ARG NEXT_PUBLIC_API_BASE_URL="/api"
# The home page is prerendered and reads APP_ENV during the build, so it is fixed here.
ARG APP_ENV=production
ENV NEXT_PUBLIC_SITE_NAME=${NEXT_PUBLIC_SITE_NAME} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL} \
    APP_ENV=${APP_ENV} \
    NEXT_OUTPUT=standalone \
    NODE_ENV=production
COPY . .
RUN pnpm build

# ---------------------------------------------------------------- runner
FROM ${NODE_IMAGE} AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Nothing at runtime needs a package manager. Removing npm and corepack shrinks the image
# and the attack surface (npm has had its own advisories).
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn* \
 && groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app

WORKDIR /app
# Application files stay owned by root and are not writable by the app user, so a
# compromised process cannot modify the code it is running.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Wraps server.js with graceful shutdown (see docker/graceful-shutdown.mjs).
COPY docker/entrypoint.mjs docker/graceful-shutdown.mjs ./
# Next writes its runtime cache here. It is the only path the app user may write to; with a
# read-only root filesystem, mount a tmpfs on it (see compose.yaml / scripts/docker-smoke.sh).
RUN mkdir -p /app/.next/cache && chown 10001:10001 /app/.next/cache

USER 10001:10001
EXPOSE 3000

# Uses Node's built-in fetch: the slim image has no curl or wget.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

# Exec form keeps node as PID 1 so it receives SIGTERM from `docker stop`. The entrypoint
# drains in-flight requests before exiting; Next's own handler would exit(143) immediately.
CMD ["node", "entrypoint.mjs"]
