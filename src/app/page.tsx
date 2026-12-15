import { LinkButton } from "@/components/ui/link-button";
import { Container } from "@/components/ui/container";
import { serverEnv } from "@/config/env.server";
import { siteDescription } from "@/config/site";

// Fully static: prerendered at build time, served from the CDN/cache, no per-request work.
export const dynamic = "force-static";

export default function HomePage() {
  return (
    <Container className="space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Modular Next.js architecture with strict TypeScript
        </h1>
        <p className="text-muted max-w-2xl text-lg">{siteDescription}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/architecture">Explore the architecture</LinkButton>
      </div>
      <p className="text-muted text-sm">
        Rendered on the server in the{" "}
        <code className="font-mono">{serverEnv.APP_ENV}</code> environment. Server
        configuration is read here and never sent to the browser.
      </p>
    </Container>
  );
}
