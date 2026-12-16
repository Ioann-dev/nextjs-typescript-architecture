# Security Policy

This repository is a technical portfolio project, not a production service. It still follows
a responsible-disclosure process so that real problems in the code, its configuration or its
dependencies can be reported and fixed.

## Reporting a vulnerability

**Please do not open a public issue or pull request for a suspected vulnerability.**

Use GitHub's private vulnerability reporting:

1. Open the repository's **Security** tab (or go directly to
   `https://github.com/Ioann-dev/nextjs-typescript-architecture/security/advisories/new`).
2. Choose **Report a vulnerability** and describe the issue.

> **Maintainer note:** private vulnerability reporting must be enabled by the repository owner
> (Settings → Code security → _Private vulnerability reporting_). Until it is enabled, the
> button above does not exist. No email address is published here on purpose; add one to this
> file only if you want to offer that channel.

A useful report includes the affected file or endpoint, the steps to reproduce, the expected
and actual behaviour, and the potential impact. Please do not include real personal data or
credentials; the project contains none.

## What to expect

This is a personal project maintained on a best-effort basis. There are no guaranteed response
times. Reports are acknowledged when seen, assessed for impact, fixed where practical, and
credited in the fix if you wish.

## Supported versions

Only the latest commit on the default branch is maintained. There are no released versions.

## Scope

**In scope:** application code, HTTP headers and Content-Security-Policy, the API route
handlers, input validation, the CI/CD workflows, and vulnerable dependencies that are actually
reachable from this code.

**Out of scope, by design.** The demo deliberately has no authentication, authorisation, rate
limiting or persistent storage, so the following are known and documented limitations, not
vulnerabilities:

- Anyone who can reach the server can read, create, change and delete tasks.
- Data lives in server memory and is lost on restart; each server instance has its own copy.
- There is no protection against high request volumes beyond fixed size limits (10 kB request
  bodies, 200 stored tasks, bounded page and search sizes).
- The Content-Security-Policy still allows inline scripts (see "Security" in the README).

Reports about these will be closed with a pointer to this section, unless they show that a
documented limit can be bypassed (for example, exceeding the 200-task cap or the body limit).

## Running the container safely

The Docker image and `compose.yaml` are hardened (non-root user, read-only filesystem, no capabilities,
`no-new-privileges`, bound to localhost), but the application inside is the unauthenticated demo.
**Do not expose it to an untrusted network.** The in-memory store is per process, so more than one replica
would serve different data.

## Automated checks

CI runs a dependency audit (`pnpm audit`), a secret scan over the files and the full Git history,
a scan that fails the build if server-only code or source maps reach the client bundle, and a container
smoke test (non-root, read-only filesystem, graceful shutdown). On public repositories it also runs GitHub
dependency review on pull requests and CodeQL. Dependabot proposes dependency and action updates. These
reduce risk but are not a substitute for review.
