# nextjs-typescript-architecture

An independent technical reference for structuring a modern Next.js application: a modular,
feature-oriented layout, strict TypeScript, validated configuration, accessible UI and a
working test setup.

This is a portfolio repository, not a product. It contains no business logic, and all content
and configuration values are synthetic.

## Status

The project is built in phases. **Phases 1 and 2 (foundation, design system and UI components) are
complete.** Later phases are planned but not implemented.

| Phase | Scope                                                | State       |
| ----- | ---------------------------------------------------- | ----------- |
| 1     | Foundation and architecture                          | Done        |
| 2     | Design system and reusable UI components             | Done        |
| 3     | Typed API integration, forms and state management    | Not started |
| 4     | Performance, accessibility and security              | Not started |
| 5     | Unit, integration and end-to-end testing             | Not started |
| 6     | Docker, GitHub Actions and engineering documentation | Not started |

## Technology stack

| Concern         | Choice                                          |
| --------------- | ----------------------------------------------- |
| Framework       | Next.js 16 (App Router, Turbopack)              |
| UI              | React 19                                        |
| Language        | TypeScript 5.9, `strict` plus additional checks |
| Styling         | Tailwind CSS 4                                  |
| Validation      | Zod 4                                           |
| Package manager | pnpm (lockfile committed)                       |
| Linting         | ESLint 9 (flat config, `eslint-config-next`)    |
| Formatting      | Prettier with the Tailwind class-sorting plugin |
| Testing         | Vitest, React Testing Library, jest-dom, jsdom  |

## Getting started

Requirements: Node.js 22.12 or newer and pnpm 12.

```bash
pnpm install
cp .env.example .env.local   # optional: every variable has a default
pnpm dev                     # http://localhost:3000
```

### Scripts

| Script              | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `pnpm dev`          | Start the development server                   |
| `pnpm build`        | Create a production build                      |
| `pnpm start`        | Serve the production build                     |
| `pnpm lint`         | Run ESLint                                     |
| `pnpm format`       | Format all files with Prettier                 |
| `pnpm format:check` | Verify formatting without writing              |
| `pnpm typecheck`    | Run the TypeScript compiler without emitting   |
| `pnpm test`         | Run the test suite once                        |
| `pnpm test:watch`   | Run tests in watch mode                        |
| `pnpm verify`       | Lint, format check, typecheck, tests and build |

## Architecture

```text
src/
├── app/          Routing only: layouts, pages, loading / error / not-found states
├── features/     Vertical slices (components, data, types) behind a public index.ts
│   ├── architecture/
│   └── component-showcase/   Demos for the /components route
├── components/
│   ├── layout/   Application shell: header, navigation, footer, skip link
│   ├── ui/       Design-system components, exported through ui/index.ts
│   └── theme/    Theme store and toggle
├── config/       Validated environment and static site configuration
├── lib/          Pure, framework-agnostic utilities
└── test/         Shared test setup and stubs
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

## Testing

```bash
pnpm test
```

Tests are colocated with the code. They cover configuration parsing, utilities, component
variants, Button loading and disabled behaviour, form-control labelling and error wiring,
dialog focus trap / Escape / focus return, tab and menu keyboard navigation, theme selection
and persistence, form validation, navigation configuration and in-page anchor integrity.
`server-only` is aliased to an empty module and a few browser APIs missing from jsdom are
shimmed in `src/test/setup.ts`; assertions on focus, keys and ARIA run against real DOM
behaviour. jsdom does not do layout, so responsive behaviour is not covered by the suite.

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

## Limitations

- Only three routes exist, and they exist to demonstrate structure and components.
- No favicon, so browsers receive a 404 for `/favicon.ico`.
- The Table component has no sorting or pagination, and there is no toast component.
- No end-to-end tests, CI pipeline or container setup yet.
- No data fetching, forms or state management yet.
- No security headers or performance measurements yet.

## Licence

No licence file has been added yet. Add one before accepting external contributions.
