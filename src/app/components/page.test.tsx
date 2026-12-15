import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ComponentsPage from "@/app/components/page";

describe("/components page", () => {
  it("has a single h1 and one labelled section per in-page link", () => {
    const { container } = render(<ComponentsPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const toc = screen.getByRole("navigation", { name: "On this page" });
    const links = within(toc).getAllByRole("link");
    expect(links.length).toBeGreaterThan(0);

    for (const link of links) {
      const id = link.getAttribute("href")?.slice(1) ?? "";
      const target = container.querySelector(`#${id}`);
      expect(target, `anchor #${id}`).not.toBeNull();
      expect(target?.tagName).toBe("SECTION");
      expect(target).toHaveAccessibleName(link.textContent ?? "");
    }
  });
});
