import type { Metadata } from "next";

import { Container } from "@/components/ui/container";
import { architectureLayers, BoundaryRules, LayerList } from "@/features/architecture";

export const metadata: Metadata = {
  title: "Architecture",
  description: "Directory layout and Server/Client Component boundaries.",
};

// Fully static: prerendered at build time, served from the CDN/cache, no per-request work.
export const dynamic = "force-static";

export default function ArchitecturePage() {
  return (
    <Container className="space-y-12">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Architecture
        </h1>
        <p className="text-muted max-w-2xl">
          The source tree is organised by responsibility. Routes compose features;
          features depend on shared components, configuration and utilities, never the
          other way round.
        </p>
      </header>

      <section aria-labelledby="layers-heading" className="space-y-4">
        <h2 id="layers-heading" className="text-xl font-semibold">
          Layers
        </h2>
        <LayerList layers={architectureLayers} />
      </section>

      <section aria-labelledby="boundaries-heading" className="space-y-4">
        <h2 id="boundaries-heading" className="text-xl font-semibold">
          Server and Client boundaries
        </h2>
        <BoundaryRules />
      </section>
    </Container>
  );
}
