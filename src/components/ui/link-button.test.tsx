import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LinkButton } from "@/components/ui/link-button";

describe("LinkButton", () => {
  it("renders an accessible link with the given href", () => {
    render(<LinkButton href="/architecture">Explore</LinkButton>);
    expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
      "href",
      "/architecture",
    );
  });

  it("applies the secondary variant styles", () => {
    render(
      <LinkButton href="/" variant="secondary">
        Home
      </LinkButton>,
    );
    expect(screen.getByRole("link", { name: "Home" })).toHaveClass("border");
  });
});
