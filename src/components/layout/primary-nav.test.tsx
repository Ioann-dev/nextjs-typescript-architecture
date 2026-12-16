import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PrimaryNav } from "@/components/layout/primary-nav";

const usePathname = vi.hoisted(() => vi.fn<() => string>());

vi.mock("next/navigation", () => ({ usePathname }));

const items = [
  { href: "/", label: "Home" },
  { href: "/architecture", label: "Architecture" },
] as const;

describe("PrimaryNav", () => {
  it("renders a labelled navigation landmark with all links", () => {
    usePathname.mockReturnValue("/");
    render(<PrimaryNav items={items} />);

    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("marks only the current page with aria-current", () => {
    usePathname.mockReturnValue("/architecture");
    render(<PrimaryNav items={items} />);

    expect(screen.getByRole("link", { name: "Architecture" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("toggles the mobile menu and exposes its state", async () => {
    usePathname.mockReturnValue("/");
    const user = userEvent.setup();
    render(<PrimaryNav items={items} />);

    const toggle = screen.getByRole("button", { name: "Menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("closes the menu on Escape", async () => {
    usePathname.mockReturnValue("/");
    const user = userEvent.setup();
    render(<PrimaryNav items={items} />);

    await user.click(screen.getByRole("button", { name: "Menu" }));
    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
