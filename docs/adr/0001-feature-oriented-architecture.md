# 0001. Feature-oriented structure with enforced layer boundaries

**Status:** Accepted

## Context

A front-end codebase organised by file type (`components/`, `hooks/`, `utils/`) stops scaling
quickly: everything can import everything, and a change to one feature touches many folders.
Conventions written in a README are not enforced and erode.

## Decision

Organise by responsibility, with a one-way dependency direction, and enforce it with lint
rules rather than documentation:

```text
app  ->  features  ->  components  ->  lib        config  ->  lib
```

- `app/` holds routing only. `features/<name>/` holds a vertical slice (components, data, types,
  server code) behind a public entry point. `components/` holds shared presentation, `lib/` pure
  utilities, `config/` validated configuration.
- ESLint `no-restricted-imports` rules make violations build errors: `lib` imports nothing above
  it, shared components never import features or routes, features never import routes or each other.
- The tasks code may not import the `@/components/ui` barrel (see ADR 0006 and Consequences).

## Consequences

- A feature can be read, tested and deleted as a unit. The rules are proven to fire on deliberate
  violations, so they are real constraints rather than aspirations.
- Cross-feature reuse must be promoted to `components/` or `lib/`, which is occasionally an extra step.
- The barrel rule exists because of a measurement: importing `@/components/ui` pulled the unused
  dropdown-menu and floating-ui code into `/tasks`, costing about 32 kB of compressed JavaScript.
