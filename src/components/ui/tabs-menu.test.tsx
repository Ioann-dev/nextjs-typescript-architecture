import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";

describe("Tabs", () => {
  function Example() {
    return (
      <Tabs defaultValue="one">
        <TabsList aria-label="Sections">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">Panel one</TabsContent>
        <TabsContent value="two">Panel two</TabsContent>
      </Tabs>
    );
  }

  it("exposes tab semantics with a single selected tab and visible panel", () => {
    render(<Example />);
    expect(screen.getByRole("tablist", { name: "Sections" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "One" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Two" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel one");
  });

  it("moves between tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole("tab", { name: "One" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Two" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel two");
  });

  it("keeps only the active tab in the tab order", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.getByRole("tab", { name: "Two" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    await user.tab();
    expect(screen.getByRole("tab", { name: "Two" })).not.toHaveFocus();
  });
});

describe("DropdownMenu", () => {
  function Example({ onSelect }: { onSelect: (name: string) => void }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => onSelect("rename")}>Rename</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect("delete")}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  it("opens from the keyboard and exposes menu semantics", async () => {
    const user = userEvent.setup();
    render(<Example onSelect={vi.fn()} />);

    await user.tab();
    await user.keyboard("{Enter}");

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
  });

  it("navigates with arrow keys and selects with Enter", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<Example onSelect={onSelect} />);

    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");

    expect(onSelect).toHaveBeenCalledWith("delete");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Example onSelect={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: "Actions" });

    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

describe("DropdownMenu keyboard navigation (regression)", () => {
  // Radix moves focus to the first item a moment *after* the menu mounts. A real
  // browser run once looked like "ArrowDown does nothing" because keys were sent
  // before that happened. These tests synchronise on the focused item, as a user
  // effectively does, and pin down the full key map.
  function Example() {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
          <DropdownMenuItem>Duplicate</DropdownMenuItem>
          <DropdownMenuItem>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const item = (name: string) => screen.getByRole("menuitem", { name });

  async function openMenu(key: string) {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard(key);
    await waitFor(() => expect(item("Rename")).toHaveFocus());
    return user;
  }

  it.each(["{Enter}", " ", "{ArrowDown}"])(
    "focuses the first item after opening with %j",
    async (key) => {
      await openMenu(key);
    },
  );

  it("moves down and up through every item", async () => {
    const user = await openMenu("{Enter}");
    await user.keyboard("{ArrowDown}");
    expect(item("Duplicate")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("Delete")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(item("Duplicate")).toHaveFocus();
  });

  it("jumps to the ends with Home and End", async () => {
    const user = await openMenu("{Enter}");
    await user.keyboard("{End}");
    expect(item("Delete")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(item("Rename")).toHaveFocus();
  });

  it("supports typeahead", async () => {
    const user = await openMenu("{Enter}");
    await user.keyboard("d");
    expect(item("Duplicate")).toHaveFocus();
  });
});
