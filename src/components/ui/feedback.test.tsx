import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Alert,
  Badge,
  Skeleton,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui";

describe("Alert", () => {
  it("uses a polite status role for non-urgent variants", () => {
    render(<Alert variant="success" title="Saved" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it.each(["warning", "danger"] as const)(
    "uses an assertive alert role for %s",
    (variant) => {
      render(<Alert variant={variant} title="Problem" />);
      expect(screen.getByRole("alert")).toBeInTheDocument();
    },
  );

  it("conveys severity in text, not only colour", () => {
    render(<Alert variant="danger" title="Failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Error: Failed");
  });
});

describe("Badge", () => {
  it("renders content with the chosen variant", () => {
    render(<Badge variant="success">Active</Badge>);
    expect(screen.getByText("Active")).toHaveClass("text-success");
  });
});

describe("Spinner", () => {
  it("exposes a status with an accessible name when labelled", () => {
    render(<Spinner label="Loading data" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading data");
  });

  it("is hidden from assistive technology when decorative", () => {
    const { container } = render(<Spinner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Skeleton", () => {
  it("is hidden from assistive technology", () => {
    const { container } = render(<Skeleton className="h-4" />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Table", () => {
  it("is named by its caption and uses scoped headers", () => {
    render(
      <Table caption="Users">
        <TableHead>
          <TableRow>
            <TableHeaderCell>Name</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableHeaderCell scope="row">Ada</TableHeaderCell>
            <TableCell>x</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const table = screen.getByRole("table", { name: "Users" });
    expect(within(table).getByRole("columnheader", { name: "Name" })).toHaveAttribute(
      "scope",
      "col",
    );
    expect(within(table).getByRole("rowheader", { name: "Ada" })).toBeInTheDocument();
  });

  it("contains visually hidden content inside the scroll region", () => {
    // Regression: `sr-only` is absolutely positioned. Without a positioned scroll
    // container it escapes the overflow clip and widens the whole page on mobile.
    render(
      <Table caption="Users">
        <TableBody />
      </Table>,
    );
    expect(screen.getByRole("region", { name: "Users" })).toHaveClass(
      "relative",
      "overflow-x-auto",
    );
  });

  it("makes the scroll region keyboard focusable", async () => {
    render(
      <Table caption="Users">
        <TableBody />
      </Table>,
    );
    expect(screen.getByRole("region", { name: "Users" })).toHaveAttribute(
      "tabindex",
      "0",
    );
  });
});
