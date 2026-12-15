import type { Metadata } from "next";

import { Container } from "@/components/ui";
import {
  ButtonsDemo,
  FeedbackDemo,
  FormDemo,
  OverlaysDemo,
  ShowcaseSection,
  TableDemo,
  TokensDemo,
} from "@/features/component-showcase";

export const metadata: Metadata = {
  title: "Components",
  description:
    "Design tokens and reusable UI components with variants, states and interactions.",
};

const sections = [
  { id: "tokens", label: "Design tokens" },
  { id: "buttons", label: "Buttons" },
  { id: "forms", label: "Form controls" },
  { id: "overlays", label: "Dialog, menu and tabs" },
  { id: "feedback", label: "Feedback and status" },
  { id: "data", label: "Table" },
] as const;

// Fully static: prerendered at build time, served from the CDN/cache, no per-request work.
export const dynamic = "force-static";

export default function ComponentsPage() {
  return (
    <Container className="space-y-14">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Components</h1>
        <p className="text-muted max-w-2xl">
          A reference of the design tokens and UI components. Use the theme switch in the
          header to compare light, dark and system themes.
        </p>
        <nav aria-label="On this page">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-accent underline underline-offset-4"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <ShowcaseSection
        id="tokens"
        title="Design tokens"
        description="Semantic tokens defined as CSS custom properties and exposed to Tailwind."
      >
        <TokensDemo />
      </ShowcaseSection>

      <ShowcaseSection
        id="buttons"
        title="Buttons"
        description="Variants, sizes, disabled and loading states."
      >
        <ButtonsDemo />
      </ShowcaseSection>

      <ShowcaseSection
        id="forms"
        title="Form controls"
        description="Labelled controls with hints and validation. Submit the empty form to see errors and focus handling."
      >
        <FormDemo />
      </ShowcaseSection>

      <ShowcaseSection
        id="overlays"
        title="Dialog, menu and tabs"
        description="Interactive patterns built on accessible primitives. Try them with the keyboard only."
      >
        <OverlaysDemo />
      </ShowcaseSection>

      <ShowcaseSection
        id="feedback"
        title="Feedback and status"
        description="Badges, alerts, cards, loading placeholders and empty states."
      >
        <FeedbackDemo />
      </ShowcaseSection>

      <ShowcaseSection
        id="data"
        title="Table"
        description="Semantic table with a caption, scoped headers and a keyboard-scrollable wrapper."
      >
        <TableDemo />
      </ShowcaseSection>
    </Container>
  );
}
