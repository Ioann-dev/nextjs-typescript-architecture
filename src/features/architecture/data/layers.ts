import type { ArchitectureLayer } from "@/features/architecture/types";

export const architectureLayers: readonly ArchitectureLayer[] = [
  {
    id: "app",
    name: "app/",
    path: "src/app",
    responsibility:
      "Routing only: layouts, pages and route states. Pages compose features and hold no business logic.",
    runtime: "server",
  },
  {
    id: "features",
    name: "features/",
    path: "src/features",
    responsibility:
      "Self-contained vertical slices with their own components, data and types. Features never import from each other.",
    runtime: "server",
  },
  {
    id: "components",
    name: "components/",
    path: "src/components",
    responsibility:
      "Shared presentation. `ui/` holds generic primitives; `layout/` holds the application shell.",
    runtime: "shared",
  },
  {
    id: "config",
    name: "config/",
    path: "src/config",
    responsibility:
      "Validated environment and static site configuration, split into server-only and public modules.",
    runtime: "shared",
  },
  {
    id: "lib",
    name: "lib/",
    path: "src/lib",
    responsibility: "Framework-agnostic, pure utilities that are trivial to unit test.",
    runtime: "shared",
  },
  {
    id: "test",
    name: "test/",
    path: "src/test",
    responsibility:
      "Shared test setup and stubs. Tests themselves are colocated with their code.",
    runtime: "shared",
  },
];
