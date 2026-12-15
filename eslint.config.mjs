import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const tests = ["**/*.test.{ts,tsx}"];
const source = (dir) => [`src/${dir}/**/*.{ts,tsx}`];

/** One restricted-imports entry: layers may only depend downwards. */
const forbid = (message, ...groups) => ({
  group: groups.flatMap((name) => [name, `${name}/*`]),
  message,
});

const noFeatures = ["@/features"];
const noComponents = ["@/components"];
const noRoutes = ["@/app"];

// The ui barrel re-exports client components (dialog, menu, tabs). Importing it pulls
// them all into the importer's bundle, so the tasks route imports modules directly.
const uiBarrel = {
  name: "@/components/ui",
  message:
    "Import from a specific module, e.g. @/components/ui/button, to keep bundles small.",
};

const otherFeatures = (self) =>
  ["architecture", "component-showcase", "tasks"]
    .filter((name) => name !== self)
    .map((name) => `@/features/${name}`);

const restrict = (files, restriction) => ({
  files,
  ignores: tests,
  rules: { "no-restricted-imports": ["error", restriction] },
});

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  {
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },

  // Architectural boundaries. Dependency direction:
  //   app -> features -> components -> lib,   config -> lib,   features never import each other.
  restrict(source("lib"), {
    patterns: [
      forbid(
        "lib is the lowest layer and must not depend on features, components or routes.",
        ...noFeatures,
        ...noComponents,
        ...noRoutes,
      ),
    ],
  }),
  restrict(source("config"), {
    patterns: [
      forbid(
        "config must not depend on features, components or routes.",
        ...noFeatures,
        ...noComponents,
        ...noRoutes,
      ),
    ],
  }),
  restrict(source("components"), {
    patterns: [
      forbid(
        "Shared components must not depend on features or routes.",
        ...noFeatures,
        ...noRoutes,
      ),
    ],
  }),
  restrict(source("features/architecture"), {
    patterns: [
      forbid("Features must not depend on routes.", ...noRoutes),
      forbid("Features must not import each other.", ...otherFeatures("architecture")),
    ],
  }),
  restrict(source("features/component-showcase"), {
    patterns: [
      forbid("Features must not depend on routes.", ...noRoutes),
      forbid(
        "Features must not import each other.",
        ...otherFeatures("component-showcase"),
      ),
    ],
  }),
  restrict(source("features/tasks"), {
    paths: [uiBarrel],
    patterns: [
      forbid("Features must not depend on routes.", ...noRoutes),
      forbid("Features must not import each other.", ...otherFeatures("tasks")),
    ],
  }),
  restrict(source("app/tasks"), { paths: [uiBarrel] }),

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);
