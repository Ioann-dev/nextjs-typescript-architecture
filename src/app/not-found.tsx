import type { Metadata } from "next";

import { Container } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/link-button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Container className="space-y-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted">The page you requested does not exist.</p>
      <LinkButton href="/">Back to home</LinkButton>
    </Container>
  );
}
